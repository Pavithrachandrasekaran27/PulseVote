
package routes

import (
	"pulsevote/controllers"
	"pulsevote/middleware"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func SetupRoutes(router *gin.Engine, db *mongo.Database) {
	// Public routes
	router.POST("/api/register", controllers.Register(db))
	router.POST("/api/login", controllers.Login(db))

	router.GET("/api/polls", controllers.GetPolls(db))
	router.GET("/api/polls/:id", controllers.GetPollByID(db))
	router.POST("/api/polls/:id/vote", controllers.Vote(db))

	// WebSocket
	router.GET("/ws/polls/:id", controllers.WebSocket)

	// Protected routes
	protected := router.Group("/api")
	protected.Use(middleware.AuthMiddleware())
	{
		protected.POST("/polls", controllers.CreatePoll(db))
	}
}
