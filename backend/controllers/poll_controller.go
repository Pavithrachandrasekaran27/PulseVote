
package controllers

import (
	"context"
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
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll"})
			return
		}

		poll.Question = strings.TrimSpace(poll.Question)

		if poll.Question == "" || len(poll.Options) < 2 {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Question and at least two options required",
			})
			return
		}

		for i := range poll.Options {
			poll.Options[i].Text = strings.TrimSpace(poll.Options[i].Text)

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

		_, err := db.Collection("polls").InsertOne(
			context.Background(), poll,
		)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Poll creation failed",
			})
			return
		}

		if err := config.RedisClient.Publish(
			context.Background(),
			"polls",
			"poll_created",
		).Err(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Poll notification failed",
			})
			return
		}

		c.JSON(http.StatusCreated, gin.H{
			"message": "Poll created successfully",
		})
	}
}
