
package controllers

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func GetPolls(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		var polls []bson.M

		cursor, err := db.Collection("polls").Find(
			context.Background(), bson.M{},
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch polls"})
			return
		}
		defer cursor.Close(context.Background())

		if err := cursor.All(context.Background(), &polls); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read polls"})
			return
		}

		c.JSON(http.StatusOK, polls)
	}
}

func GetPollByID(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		pollID, err := bson.ObjectIDFromHex(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
			return
		}

		var poll bson.M

		err = db.Collection("polls").FindOne(
			context.Background(),
			bson.M{"_id": pollID},
		).Decode(&poll)

		if err == mongo.ErrNoDocuments {
			c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
			return
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch poll"})
			return
		}

		c.JSON(http.StatusOK, poll)
	}
}
