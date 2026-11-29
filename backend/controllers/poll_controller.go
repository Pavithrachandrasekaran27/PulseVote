
package controllers

import (
	"log"
	"net/http"
	"strings"
	"time"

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
				"error": "Invalid poll",
			})
			return
		}

		poll.Question = strings.TrimSpace(poll.Question)

		if poll.Question == "" || len(poll.Options) < 2 {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Question and at least two options required",
			})
			return
		}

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

		poll.CreatedBy = userIDString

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
					"error": "Options cannot be empty",
				})
				return
			}

			poll.Options[i].Votes = 0
		}

		poll.ID = bson.NewObjectID()
		poll.CreatedAt = time.Now()

		ctx := c.Request.Context()

		_, err := db.Collection("polls").InsertOne(ctx, poll)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Poll creation failed",
			})
			return
		}

		if config.RedisClient != nil {
			err := config.RedisClient.Publish(
				ctx,
				"polls",
				"poll_created",
			).Err()

			if err != nil {
				log.Printf("Redis notification failed: %v", err)
			}
		} else {
			log.Println("Redis client is not initialized")
		}

		c.JSON(http.StatusCreated, gin.H{
			"message": "Poll created successfully",
		})
	}
}
