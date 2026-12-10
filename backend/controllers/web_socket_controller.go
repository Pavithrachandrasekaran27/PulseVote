package controllers

import (
	"log"
	"net/http"

	"pulsevote/config"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		origin := r.Header.Get("Origin")

		return origin == "http://localhost:5173" ||
			origin == "https://pulsevote-frontend.onrender.com"
	},
}

func WebSocket(c *gin.Context) {
	pollID := c.Param("id")

	log.Println("WebSocket request received:", pollID)

	if config.RedisClient == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"error": "Redis is not available",
		})
		return
	}

	channel := "poll:" + pollID

	if pollID == "all" {
		channel = "polls"
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Println("WebSocket upgrade error:", err)
		return
	}
	defer conn.Close()

	ctx := c.Request.Context()

	pubsub := config.RedisClient.Subscribe(ctx, channel)
	defer pubsub.Close()

	_, err = pubsub.Receive(ctx)
	if err != nil {
		log.Println("Redis subscription error:", err)
		return
	}

	log.Println("WebSocket connected to Redis channel:", channel)

	done := make(chan struct{})

	go func() {
		defer close(done)

		for {
			if _, _, err := conn.ReadMessage(); err != nil {
				return
			}
		}
	}()

	for {
		select {
		case msg, ok := <-pubsub.Channel():
			if !ok {
				return
			}

			if err := conn.WriteMessage(
				websocket.TextMessage,
				[]byte(msg.Payload),
			); err != nil {
				log.Println("WebSocket write error:", err)
				return
			}

		case <-done:
			return

		case <-ctx.Done():
			return
		}
	}
}