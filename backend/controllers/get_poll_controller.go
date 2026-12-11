
package controllers

import (
	"net/http"

	"pulsevote/models"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

func GetPolls(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var polls []models.Poll

		cursor, err := db.Collection("polls").Find(
			c.Request.Context(),
			bson.M{},
			options.Find().SetSort(bson.D{
				{Key: "created_at", Value: -1},
			}),
		)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to fetch polls",
			})
			return
		}
		defer cursor.Close(c.Request.Context())

		if err := cursor.All(c.Request.Context(), &polls); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to read polls",
			})
			return
		}

		userIDs := make(map[string]bool)

		for _, poll := range polls {
			if poll.CreatedBy != "" {
				userIDs[poll.CreatedBy] = true
			}
		}

		names := make(map[string]string)

		for userID := range userIDs {
			objectID, err := bson.ObjectIDFromHex(userID)
			if err != nil {
				continue
			}

			var user models.User

			err = db.Collection("users").FindOne(
				c.Request.Context(),
				bson.M{"_id": objectID},
			).Decode(&user)

			if err == nil {
				names[userID] = user.Name
			}
		}

		for i := range polls {
			polls[i].CreatorName = names[polls[i].CreatedBy]
		}

		c.JSON(http.StatusOK, polls)
	}
}

func GetPollByID(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		pollID, err := bson.ObjectIDFromHex(c.Param("id"))

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid poll ID",
			})
			return
		}

		var poll models.Poll

		err = db.Collection("polls").FindOne(
			c.Request.Context(),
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
				"error": "Failed to fetch poll",
			})
			return
		}

		if poll.CreatedBy != "" {
			objectID, err := bson.ObjectIDFromHex(poll.CreatedBy)
			if err == nil {
				var user models.User

				err = db.Collection("users").FindOne(
					c.Request.Context(),
					bson.M{"_id": objectID},
				).Decode(&user)

				if err == nil {
					poll.CreatorName = user.Name
				}
			}
		}

		c.JSON(http.StatusOK, poll)
	}
}

// Check whether the logged-in user has already voted in this poll.
func CheckMyVote(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		pollID, err := bson.ObjectIDFromHex(c.Param("id"))

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid poll ID",
			})
			return
		}

		userID, exists := c.Get("userId")
		if !exists {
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

		err = db.Collection("votes").FindOne(
			c.Request.Context(),
			bson.M{
				"poll_id":  pollID,
				"voter_id": userIDString,
			},
		).Err()

		if err == mongo.ErrNoDocuments {
			c.JSON(http.StatusOK, gin.H{
				"hasVoted": false,
			})
			return
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to check vote status",
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"hasVoted": true,
		})
	}
}
