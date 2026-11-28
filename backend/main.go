
package main

import (
	"log"
	"net/http"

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
		c.JSON(http.StatusOK, gin.H{
			"message":  "PulseVote API is running!",
			"database": db.Name(),
			"redis":    "Connected",
		})
	})

	routes.SetupRoutes(router, db)

	if err := router.Run(":8080"); err != nil {
		log.Fatal(err)
	}
}
