
package main

import (
	"log"
	"net/http"
	"os"

	"pulsevote/config"
	"pulsevote/routes"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	db, err := config.ConnectDB()
	if err != nil {
		log.Fatal("Database connection failed:", err)
	}

	config.ConnectRedis()

	router := gin.Default()

	router.Use(cors.New(cors.Config{
		AllowOrigins: []string{
			"http://localhost:5173",
			"https://pulsevote-frontend.onrender.com",
		},
		AllowMethods: []string{
			"GET", "POST", "PUT", "DELETE", "OPTIONS",
		},
		AllowHeaders: []string{
			"Origin", "Content-Type", "Authorization",
		},
		AllowCredentials: true,
	}))

	router.GET("/", func(c *gin.Context) {
		redisStatus := "Connected"

		if config.RedisClient == nil ||
			config.RedisClient.Ping(c.Request.Context()).Err() != nil {
			redisStatus = "Disconnected"
		}

		c.JSON(http.StatusOK, gin.H{
			"message":  "PulseVote API is running!",
			"database": db.Name(),
			"redis":    redisStatus,
		})
	})

	routes.SetupRoutes(router, db)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Println("PulseVote server starting on port:", port)

	if err := router.Run(":" + port); err != nil {
		log.Fatal("Server startup failed:", err)
	}
}
