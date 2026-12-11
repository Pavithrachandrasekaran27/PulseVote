
package controllers

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"os"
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

type ResendEmailRequest struct {
	From    string   `json:"from"`
	To      []string `json:"to"`
	Subject string   `json:"subject"`
	HTML    string   `json:"html"`
}

func sendResetEmail(to, name, resetLink string) error {
	apiKey := os.Getenv("RESEND_API_KEY")
	from := os.Getenv("RESEND_FROM")

	if apiKey == "" || from == "" {
		return gin.Error{
			Err: http.ErrMissingFile,
		}
	}

	email := ResendEmailRequest{
		From:    from,
		To:      []string{to},
		Subject: "PulseVote Password Reset",
		HTML: `
			<h2>Hello ` + name + `,</h2>
			<p>You requested to reset your PulseVote password.</p>
			<p>Click the link below to create a new password:</p>
			<p><a href="` + resetLink + `">Reset My Password</a></p>
			<p>This link expires in 30 minutes.</p>
			<p>If you did not request this, please ignore this email.</p>
		`,
	}

	body, err := json.Marshal(email)
	if err != nil {
		return err
	}

	req, err := http.NewRequestWithContext(
		context.Background(),
		http.MethodPost,
		"https://api.resend.com/emails",
		bytes.NewBuffer(body),
	)
	if err != nil {
		return err
	}

	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 20 * time.Second}

	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		responseBody, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		log.Printf("Resend API error: status=%d response=%s", resp.StatusCode, string(responseBody))
		return http.ErrNotSupported
	}

	return nil
}

func ForgotPassword(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input ForgotPasswordInput

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid email"})
			return
		}

		input.Email = strings.ToLower(strings.TrimSpace(input.Email))

		if input.Email == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Email is required"})
			return
		}

		var user models.User

		err := db.Collection("users").FindOne(
			c.Request.Context(),
			bson.M{"email": input.Email},
		).Decode(&user)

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

		frontendURL := strings.TrimRight(os.Getenv("FRONTEND_URL"), "/")

		if frontendURL == "" {
			_, _ = resetCollection.DeleteOne(ctx, bson.M{"tokenHash": tokenHash})
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Frontend URL is not configured"})
			return
		}

		resetLink := frontendURL + "/reset-password?token=" + token

		err = sendResetEmail(user.Email, user.Name, resetLink)
		if err != nil {
			_, _ = resetCollection.DeleteOne(ctx, bson.M{"tokenHash": tokenHash})
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not send reset email. Please check email service settings."})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "Password reset link sent successfully. Please check your email.",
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

		_, _ = db.Collection("password_resets").DeleteMany(
			ctx,
			bson.M{"userId": reset.UserID},
		)

		c.JSON(http.StatusOK, gin.H{
			"message": "Password reset successful. Please login with your new password.",
		})
	}
}
