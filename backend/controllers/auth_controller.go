
package config

import (
	"context"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/v2/bson"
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

	db := client.Database("pulsevote")

	// Prevent duplicate votes by the same user in a poll.
	_, err = db.Collection("votes").Indexes().CreateOne(
		ctx,
		mongo.IndexModel{
			Keys: bson.D{
				{Key: "poll_id", Value: 1},
				{Key: "voter_id", Value: 1},
			},
			Options: options.Index().SetUnique(true),
		},
	)
	if err != nil {
		_ = client.Disconnect(context.Background())
		return nil, fmt.Errorf("Vote index creation failed: %w", err)
	}

	// Prevent multiple accounts from using the same email.
	_, err = db.Collection("users").Indexes().CreateOne(
		ctx,
		mongo.IndexModel{
			Keys: bson.D{
				{Key: "email", Value: 1},
			},
			Options: options.Index().SetUnique(true),
		},
	)
	if err != nil {
		_ = client.Disconnect(context.Background())
		return nil, fmt.Errorf("User email index creation failed: %w", err)
	}

	fmt.Println("MongoDB Connected Successfully!")

	return db, nil
}
