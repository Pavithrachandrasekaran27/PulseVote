package config

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

func ConnectDB() (*mongo.Database, error) {
	err := godotenv.Load()
	if err != nil {
		return nil, err
	}

	mongoURL := os.Getenv("MONGO_URI")
	if mongoURL == "" {
		return nil, fmt.Errorf("MongoDB URL is missing")
	}

	client, err := mongo.Connect(
		options.Client().ApplyURI(mongoURL),
	)
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(
		context.Background(), 10*time.Second,
	)
	defer cancel()

	err = client.Ping(ctx, nil)
	if err != nil {
		return nil, err
	}

	fmt.Println("MongoDB Connected Successfully!")

	return client.Database("pulsevote"), nil
}
