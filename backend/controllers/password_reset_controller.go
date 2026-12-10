
package controllers

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/smtp"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"pulsevote/models"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"golang.org/x/crypto/bcrypt"
)

type ForgotPasswordInput struct {
	Email string `json:"email"`
}

type ResetPasswordInput struct {
	Token       string `json:"token"`
	NewPassword string `json:"newPassword"`
}

type PasswordReset struct {
	ID        bson.ObjectID `bson:"_id,omitempty"`
	UserID    bson.ObjectID `bson:"userId"`
	TokenHash string        `bson:"tokenHash"`
	ExpiresAt time.Time     `bson:"expiresAt"`
}

func ForgotPassword(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input ForgotPasswordInput

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid email"})
			return
		}

		input.Email = strings.TrimSpace(input.Email)

		if input.Email == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Email is required"})
			return
		}

		var user models.User

		err := db.Collection("users").FindOne(
			c.Request.Context(),
			bson.M{"email": input.Email},
		).Decode(&user)

		// Do not reveal whether the email is registered.
		if err == mongo.ErrNoDocuments {
			c.JSON(http.StatusOK, gin.H{
				"message": "If the email is registered, a reset link will be sent.",
			})
			return
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Request failed"})
			return
		}

		randomToken := make([]byte, 32)
		if _, err := rand.Read(randomToken); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not generate reset link"})
			return
		}

		token := hex.EncodeToString(randomToken)
		hash := sha256.Sum256([]byte(token))
		tokenHash := hex.EncodeToString(hash[:])

		ctx := c.Request.Context()
		resetCollection := db.Collection("password_resets")

		// Invalidate previous reset links for this user.
		_, err = resetCollection.DeleteMany(ctx, bson.M{"userId": user.ID})
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Request failed"})
			return
		}

		reset := PasswordReset{
			UserID:    user.ID,
			TokenHash: tokenHash,
			ExpiresAt: time.Now().Add(30 * time.Minute),
		}

		_, err = resetCollection.InsertOne(ctx, reset)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not create reset link"})
			return
		}

		host := os.Getenv("SMTP_HOST")
		port := os.Getenv("SMTP_PORT")
		username := os.Getenv("SMTP_USERNAME")
		password := os.Getenv("SMTP_PASSWORD")
		from := os.Getenv("SMTP_FROM")
		frontendURL := strings.TrimRight(os.Getenv("FRONTEND_URL"), "/")

		if port == "" {
			port = "587"
		}
		if from == "" {
			from = username
		}

		if host == "" || username == "" || password == "" || from == "" || frontendURL == "" {
			_, _ = resetCollection.DeleteOne(ctx, bson.M{"tokenHash": tokenHash})
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Email service is not configured"})
			return
		}

		resetLink := frontendURL + "/reset-password?token=" + url.QueryEscape(token)

		message := []byte(
			"To: " + user.Email + "\r\n" +
				"Subject: PulseVote Password Reset\r\n" +
				"MIME-Version: 1.0\r\n" +
				"Content-Type: text/plain; charset=UTF-8\r\n\r\n" +
				"Hello " + user.Name + ",\r\n\r\n" +
				"Use the link below to reset your PulseVote password:\r\n\r\n" +
				resetLink + "\r\n\r\n" +
				"This link expires in 30 minutes. If you did not request this, ignore this email.\r\n",
		)

		portNumber, err := strconv.Atoi(port)
		if err != nil || portNumber < 1 || portNumber > 65535 {
			_, _ = resetCollection.DeleteOne(ctx, bson.M{"tokenHash": tokenHash})
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Email service configuration is invalid"})
			return
		}

		auth := smtp.PlainAuth("", username, password, host)
		err = smtp.SendMail(
			fmt.Sprintf("%s:%d", host, portNumber),
			auth,
			from,
			[]string{user.Email},
			message,
		)

		if err != nil {
			_, _ = resetCollection.DeleteOne(ctx, bson.M{"tokenHash": tokenHash})
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not send reset email"})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "If the email is registered, a reset link will be sent.",
		})
	}
}

func ResetPassword(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input ResetPasswordInput

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
			return
		}

		if input.Token == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Reset token is required"})
			return
		}

		if len(input.NewPassword) < 8 || len([]byte(input.NewPassword)) > 72 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Password must be 8 to 72 bytes"})
			return
		}

		hash := sha256.Sum256([]byte(input.Token))
		tokenHash := hex.EncodeToString(hash[:])

		var reset PasswordReset

		err := db.Collection("password_resets").FindOne(
			c.Request.Context(),
			bson.M{
				"tokenHash": tokenHash,
				"expiresAt": bson.M{"$gt": time.Now()},
			},
		).Decode(&reset)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Reset link is invalid or expired"})
			return
		}

		hashedPassword, err := bcrypt.GenerateFromPassword(
			[]byte(input.NewPassword),
			bcrypt.DefaultCost,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not update password"})
			return
		}

		ctx := c.Request.Context()

		result, err := db.Collection("users").UpdateOne(
			ctx,
			bson.M{"_id": reset.UserID},
			bson.M{"$set": bson.M{"password": string(hashedPassword)}},
		)

		if err != nil || result.MatchedCount == 0 {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not update password"})
			return
		}

		// Remove the used reset link.
		_, _ = db.Collection("password_resets").DeleteMany(
			ctx,
			bson.M{"userId": reset.UserID},
		)

		c.JSON(http.StatusOK, gin.H{
			"message": "Password reset successful. Please login with your new password.",
		})
	}
}
