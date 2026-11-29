
package config

import (
	"context"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

func ConnectDB() (*mongo.Database, error) {
	_ = godotenv.Load()

	mongoURL := strings.TrimSpace(os.Getenv("MONGO_URI"))

	if mongoURL == "" {
		return nil, fmt.Errorf("MongoDB URL is missing")
	}

	client, err := mongo.Connect(
		options.Client().ApplyURI(mongoURL),
	)
	if err != nil {
		return nil, fmt.Errorf("MongoDB connection failed: %w", err)
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	if err := client.Ping(ctx, nil); err != nil {
		_ = client.Disconnect(context.Background())
		return nil, fmt.Errorf("MongoDB ping failed: %w", err)
	}

	fmt.Println("MongoDB Connected Successfully!")

	return client.Database("pulsevote"), nil
}
