
package controllers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func GetPolls(db *mongo.Database) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := c.Request.Context()

		polls := make([]bson.M, 0)

		cursor, err := db.Collection("polls").Find(
			ctx,
			bson.M{},
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to fetch polls",
			})
			return
		}
		defer cursor.Close(ctx)

		if err := cursor.All(ctx, &polls); err != nil {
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

		var poll bson.M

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
