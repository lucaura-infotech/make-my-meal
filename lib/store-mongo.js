// MongoDB storage. Users live in the "users" collection, one document per user, _id = email.
// Set MONGODB_URI (and optionally MONGODB_DB, default "makemymeal").
import { MongoClient } from "mongodb";

let ready; // cached across warm serverless invocations

function collection(uri, dbName) {
  if (!ready) {
    const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    ready = client.connect()
      .then(async (c) => {
        const users = c.db(dbName).collection("users");
        await users.createIndex({ createdAt: -1 }).catch(() => {});
        return users;
      })
      .catch((e) => { ready = undefined; throw e; });
  }
  return ready;
}

const idOf = (key) => String(key).replace(/^user:/, "");

export function mongoStore(uri, dbName = "makemymeal") {
  if (!uri) throw new Error("MONGODB_URI is missing");
  return {
    get: async (key) => {
      const users = await collection(uri, dbName);
      const doc = await users.findOne({ _id: idOf(key) });
      if (!doc) return null;
      const { _id, ...user } = doc;
      return user;
    },
    set: async (key, value) => {
      const users = await collection(uri, dbName);
      const { _id, ...doc } = value;
      await users.replaceOne({ _id: idOf(key) }, doc, { upsert: true });
    },
  };
}
