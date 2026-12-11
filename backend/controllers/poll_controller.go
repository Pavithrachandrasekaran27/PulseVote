package controllers

import (
	"log"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"pulsevote/config"
	"pulsevote/models"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func CreatePoll(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var poll models.Poll

		if err := c.ShouldBindJSON(&poll); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid poll data",
			})
			return
		}

		poll.Question = strings.TrimSpace(poll.Question)

		// Validate question
		if poll.Question == "" {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Poll question is required",
			})
			return
		}

		if utf8.RuneCountInString(poll.Question) > 200 {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Question cannot exceed 200 characters",
			})
			return
		}

		// Validate number of options
		if len(poll.Options) < 2 || len(poll.Options) > 5 {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "A poll must have between 2 and 5 options",
			})
			return
		}

		// Validate logged-in user
		userID, ok := c.Get("userId")
		if !ok {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "Unauthorized",
			})
			return
		}

		userIDString, ok := userID.(string)
		if !ok || userIDString == "" {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "Invalid user ID",
			})
			return
		}

		// Validate options
		seenOptionIDs := make(map[string]bool)

		for i := range poll.Options {
			poll.Options[i].ID = strings.TrimSpace(poll.Options[i].ID)
			poll.Options[i].Text = strings.TrimSpace(poll.Options[i].Text)

			if poll.Options[i].ID == "" || seenOptionIDs[poll.Options[i].ID] {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": "Option IDs must be present and unique",
				})
				return
			}

			seenOptionIDs[poll.Options[i].ID] = true

			if poll.Options[i].Text == "" {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": "Option text is required",
				})
				return
			}

			if utf8.RuneCountInString(poll.Options[i].Text) > 25 {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": "Each option cannot exceed 25 characters",
				})
				return
			}

			poll.Options[i].Votes = 0
		}

		// Set poll details
		poll.ID = bson.NewObjectID()
		poll.CreatedAt = time.Now()
		poll.CreatedBy = userIDString
		poll.Closed = false

		ctx := c.Request.Context()

		// Save poll to MongoDB
		_, err := db.Collection("polls").InsertOne(ctx, poll)
		if err != nil {
			log.Printf("Poll creation failed: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Poll creation failed",
			})
			return
		}

		// Notify connected clients through Redis
		if config.RedisClient != nil {
			if err := config.RedisClient.Publish(
				ctx,
				"polls",
				"poll_created",
			).Err(); err != nil {
				log.Printf("Redis notification failed: %v", err)
			}
		}

		c.JSON(http.StatusCreated, gin.H{
			"message": "Poll created successfully",
			"pollId":  poll.ID.Hex(),
		})
	}
}
