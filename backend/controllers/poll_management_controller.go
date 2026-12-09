
package controllers

import (
	"log"
	"net/http"

	"pulsevote/config"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func ClosePoll(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		pollID, err := bson.ObjectIDFromHex(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid poll ID",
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

		ctx := c.Request.Context()

		result, err := db.Collection("polls").UpdateOne(
			ctx,
			bson.M{
				"_id":        pollID,
				"created_by": userIDString,
			},
			bson.M{
				"$set": bson.M{
					"closed": true,
				},
			},
		)

		if err != nil {
			log.Printf("Poll closing failed: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Unable to close poll",
			})
			return
		}

		if result.MatchedCount == 0 {
			var poll bson.M
			err := db.Collection("polls").FindOne(
				ctx,
				bson.M{"_id": pollID},
			).Decode(&poll)

			if err == mongo.ErrNoDocuments {
				c.JSON(http.StatusNotFound, gin.H{
					"error": "Poll not found",
				})
				return
			}

			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{
					"error": "Unable to find poll",
				})
				return
			}

			c.JSON(http.StatusForbidden, gin.H{
				"error": "Only the poll creator can close this poll",
			})
			return
		}

		if config.RedisClient != nil {
			_ = config.RedisClient.Publish(
				ctx,
				"poll:"+pollID.Hex(),
				"poll_closed",
			).Err()

			_ = config.RedisClient.Publish(
				ctx,
				"polls",
				"poll_updated",
			).Err()
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "Poll closed successfully",
		})
	}
}

func DeletePoll(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		pollID, err := bson.ObjectIDFromHex(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid poll ID",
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

		ctx := c.Request.Context()

		result, err := db.Collection("polls").DeleteOne(
			ctx,
			bson.M{
				"_id":        pollID,
				"created_by": userIDString,
			},
		)

		if err != nil {
			log.Printf("Poll deletion failed: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Unable to delete poll",
			})
			return
		}

		if result.DeletedCount == 0 {
			var poll bson.M
			err := db.Collection("polls").FindOne(
				ctx,
				bson.M{"_id": pollID},
			).Decode(&poll)

			if err == mongo.ErrNoDocuments {
				c.JSON(http.StatusNotFound, gin.H{
					"error": "Poll not found",
				})
				return
			}

			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{
					"error": "Unable to find poll",
				})
				return
			}

			c.JSON(http.StatusForbidden, gin.H{
				"error": "Only the poll creator can delete this poll",
			})
			return
		}

		// Remove the vote records belonging to this poll.
		_, err = db.Collection("votes").DeleteMany(
			ctx,
			bson.M{"poll_id": pollID},
		)
		if err != nil {
			log.Printf("Vote cleanup failed: %v", err)
		}

		if config.RedisClient != nil {
			_ = config.RedisClient.Publish(
				ctx,
				"poll:"+pollID.Hex(),
				"poll_deleted",
			).Err()

			_ = config.RedisClient.Publish(
				ctx,
				"polls",
				"poll_deleted",
			).Err()
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "Poll deleted successfully",
		})
	}
}
