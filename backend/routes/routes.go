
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

	// Public WebSocket route
	router.GET("/ws/polls/:id", controllers.WebSocket)

	// Protected routes
	protected := router.Group("/api")
	protected.Use(middleware.AuthMiddleware())
	{
		protected.POST("/polls", controllers.CreatePoll(db))
		protected.POST("/polls/:id/vote", controllers.Vote(db))
		protected.PUT("/polls/:id/close", controllers.ClosePoll(db))
		protected.DELETE("/polls/:id", controllers.DeletePoll(db))
	}
}
