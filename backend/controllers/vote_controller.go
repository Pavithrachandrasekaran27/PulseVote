
package controllers

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"pulsevote/config"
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

		if err := c.ShouldBindJSON(&input); err != nil || input.OptionID == "" {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid option",
			})
			return
		}

		result, err := db.Collection("polls").UpdateOne(
			context.Background(),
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

		if err != nil || result.MatchedCount == 0 {
			c.JSON(http.StatusNotFound, gin.H{
				"error": "Poll or option not found",
			})
			return
		}

		config.RedisClient.Publish(
			context.Background(),
			"poll:"+pollID.Hex(),
			"vote_updated",
		)

		c.JSON(http.StatusOK, gin.H{
			"message": "Vote recorded",
		})
	}
}
