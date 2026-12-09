
package controllers

import (
	"log"
	"net/http"
	"strings"
	"time"

	"pulsevote/config"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func Vote(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		pollID, err := bson.ObjectIDFromHex(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
			return
		}

		userID, exists := c.Get("userId")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
			return
		}

		userIDString, ok := userID.(string)
		if !ok || userIDString == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid user ID"})
			return
		}

		var input struct {
			OptionID string `json:"optionId"`
		}

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vote data"})
			return
		}

		input.OptionID = strings.TrimSpace(input.OptionID)
		if input.OptionID == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Option ID is required"})
			return
		}

		ctx := c.Request.Context()
		votes := db.Collection("votes")
		polls := db.Collection("polls")

		_, err = votes.InsertOne(ctx, bson.M{
			"poll_id":    pollID,
			"voter_id":   userIDString,
			"option_id":  input.OptionID,
			"created_at": time.Now(),
		})

		if mongo.IsDuplicateKeyError(err) {
			c.JSON(http.StatusConflict, gin.H{
				"error": "You have already voted in this poll",
			})
			return
		}

		if err != nil {
			log.Printf("Vote record creation failed: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to record vote"})
			return
		}

		result, err := polls.UpdateOne(
			ctx,
			bson.M{
				"_id":        pollID,
				"closed":     bson.M{"$ne": true},
				"options.id": input.OptionID,
			},
			bson.M{
				"$inc": bson.M{"options.$.votes": 1},
			},
		)

		if err != nil || result.MatchedCount == 0 {
			_, _ = votes.DeleteOne(ctx, bson.M{
				"poll_id":  pollID,
				"voter_id": userIDString,
			})

			if err != nil {
				log.Printf("Vote update failed: %v", err)
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to record vote"})
				return
			}

			var poll bson.M
			findErr := polls.FindOne(ctx, bson.M{"_id": pollID}).Decode(&poll)

			if findErr == mongo.ErrNoDocuments {
				c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
			} else if findErr == nil && poll["closed"] == true {
				c.JSON(http.StatusConflict, gin.H{"error": "This poll is closed"})
			} else {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid option"})
			}
			return
		}

		if config.RedisClient != nil {
			_ = config.RedisClient.Publish(
				ctx, "poll:"+pollID.Hex(), "vote_updated",
			).Err()
		}

		c.JSON(http.StatusOK, gin.H{"message": "Vote recorded successfully"})
	}
}
