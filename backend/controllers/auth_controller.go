
package controllers

import (
	"net/http"
	"net/mail"
	"os"
	"strings"
	"time"

	"pulsevote/models"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"golang.org/x/crypto/bcrypt"
)

type RegisterInput struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type LoginInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func Register(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input RegisterInput

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid data"})
			return
		}

		input.Name = strings.TrimSpace(input.Name)
		input.Email = strings.TrimSpace(input.Email)

		if input.Name == "" || input.Email == "" || input.Password == "" {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "All fields required",
			})
			return
		}

		parsedEmail, err := mail.ParseAddress(input.Email)
		if err != nil || parsedEmail.Address != input.Email {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid email address",
			})
			return
		}

		if len(input.Password) < 8 || len([]byte(input.Password)) > 72 {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Password must be 8 to 72 bytes",
			})
			return
		}

		collection := db.Collection("users")
		ctx := c.Request.Context()

		err = collection.FindOne(
			ctx,
			map[string]interface{}{"email": input.Email},
		).Err()

		if err == nil {
			c.JSON(http.StatusConflict, gin.H{
				"error": "Email already exists",
			})
			return
		}

		if err != mongo.ErrNoDocuments {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Database error",
			})
			return
		}

		hashedPassword, err := bcrypt.GenerateFromPassword(
			[]byte(input.Password),
			bcrypt.DefaultCost,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Password encryption failed",
			})
			return
		}

		user := models.User{
			Name:      input.Name,
			Email:     input.Email,
			Password:  string(hashedPassword),
			CreatedAt: time.Now(),
		}

		_, err = collection.InsertOne(ctx, user)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Registration failed",
			})
			return
		}

		c.JSON(http.StatusCreated, gin.H{
			"message": "Registration successful",
		})
	}
}

func Login(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input LoginInput

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid data",
			})
			return
		}

		input.Email = strings.TrimSpace(input.Email)

		if input.Email == "" || input.Password == "" {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Email and password are required",
			})
			return
		}

		var user models.User

		err := db.Collection("users").FindOne(
			c.Request.Context(),
			map[string]interface{}{"email": input.Email},
		).Decode(&user)

		if err == mongo.ErrNoDocuments {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "Invalid email or password",
			})
			return
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Database error",
			})
			return
		}

		if bcrypt.CompareHashAndPassword(
			[]byte(user.Password),
			[]byte(input.Password),
		) != nil {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "Invalid email or password",
			})
			return
		}

		secret := os.Getenv("JWT_SECRET")

		if secret == "" {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Server authentication configuration error",
			})
			return
		}

		token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
			"userId": user.ID.Hex(),
			"exp":    time.Now().Add(24 * time.Hour).Unix(),
		})

		tokenString, err := token.SignedString([]byte(secret))
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Token generation failed",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "Login successful",
			"token":   tokenString,
			"name":    user.Name,
		})
	}
}
