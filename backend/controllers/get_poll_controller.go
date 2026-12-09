
package controllers

import (
	"net/http"

	"pulsevote/models"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func GetPolls(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var polls []models.Poll

		cursor, err := db.Collection("polls").Find(
			c.Request.Context(),
			bson.M{},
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

		c.JSON(http.StatusOK, poll)
	}
}
