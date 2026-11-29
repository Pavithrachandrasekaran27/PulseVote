
package controllers

import (
	"log"
	"net/http"
	"strings"

	"pulsevote/config"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func Vote(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		pollID, err := bson.ObjectIDFromHex(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid poll ID",
			})
			return
		}

		var input struct {
			OptionID string `json:"optionId"`
		}

		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid option",
			})
			return
		}

		input.OptionID = strings.TrimSpace(input.OptionID)

		if input.OptionID == "" {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Option ID is required",
			})
			return
		}

		ctx := c.Request.Context()

		result, err := db.Collection("polls").UpdateOne(
			ctx,
			bson.M{
				"_id":        pollID,
				"options.id": input.OptionID,
			},
			bson.M{
				"$inc": bson.M{
					"options.$.votes": 1,
				},
			},
		)

		if err != nil {
			log.Printf("Vote update failed: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to record vote",
			})
			return
		}

		if result.MatchedCount == 0 {
			c.JSON(http.StatusNotFound, gin.H{
				"error": "Poll or option not found",
			})
			return
		}

		if config.RedisClient != nil {
			err := config.RedisClient.Publish(
				ctx,
				"poll:"+pollID.Hex(),
				"vote_updated",
			).Err()

			if err != nil {
				log.Printf("Redis vote notification failed: %v", err)
			}
		} else {
			log.Println("Redis client is not initialized")
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "Vote recorded",
		})
	}
}
