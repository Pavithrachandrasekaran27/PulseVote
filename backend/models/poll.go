
package models

import (
	"time"

	"go.mongodb.org/mongo-driver/v2/bson"
)

type Poll struct {
	ID          bson.ObjectID `bson:"_id,omitempty" json:"id"`
	Question    string        `bson:"question" json:"question"`
	Options     []Option      `bson:"options" json:"options"`
	CreatedAt   time.Time     `bson:"created_at" json:"createdAt"`
	CreatedBy   string        `bson:"created_by" json:"createdBy"`
	CreatorName string        `bson:"creator_name,omitempty" json:"creatorName"`
	Closed      bool          `bson:"closed" json:"closed"`
}

type Option struct {
	ID    string `bson:"id" json:"id"`
	Text  string `bson:"text" json:"text"`
	Votes int    `bson:"votes" json:"votes"`
}
