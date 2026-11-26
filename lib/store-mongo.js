// MongoDB storage.
//   users    — one document per user, _id = email
//   admins   — the administrator account, _id = "administrator"
//   events   — activity log (auto-deleted after 180 days)
// Only plain strings are ever used as _id / filter values, so query-operator injection is not possible.
// Env: MONGODB_URI, optional MONGODB_DB (default "makemymeal").
import { MongoClient } from "mongodb";

let ready; // cached across warm serverless invocations

function database(uri, dbName) {
  if (!ready) {
    const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    ready = client.connect()
      .then(async (c) => {
        const db = c.db(dbName);
        await Promise.all([
          db.collection("users").createIndex({ createdAt: -1 }),
          db.collection("events").createIndex({ at: -1 }),
          db.collection("events").createIndex({ email: 1, at: -1 }),
          db.collection("events").createIndex({ at: 1 }, { expireAfterSeconds: 180 * 86400, name: "ttl_180d" }),
        ]).catch(() => {});
        return db;
      })
      .catch((e) => { ready = undefined; throw e; });
  }
  return ready;
}

const COLLECTIONS = { user: "users", admin: "admins" };
function split(key) {
  const [ns, ...rest] = String(key).split(":");
  const col = COLLECTIONS[ns];
  if (!col) throw new Error(`Unknown key namespace: ${ns}`);
  return { col, id: rest.join(":") };
}
const strip = (doc) => { if (!doc) return null; const { _id, ...rest } = doc; return rest; };

export function mongoStore(uri, dbName = "makemymeal") {
  if (!uri) throw new Error("MONGODB_URI is missing");
  const db = () => database(uri, dbName);
  return {
    get: async (key) => {
      const { col, id } = split(key);
      return strip(await (await db()).collection(col).findOne({ _id: id }));
    },
    set: async (key, value) => {
      const { col, id } = split(key);
      const { _id, ...doc } = value;
      await (await db()).collection(col).replaceOne({ _id: id }, doc, { upsert: true });
    },
    del: async (key) => {
      const { col, id } = split(key);
      await (await db()).collection(col).deleteOne({ _id: id });
    },
    listUsers: async () => {
      const docs = await (await db()).collection("users")
        .find({}, { projection: { passwordHash: 0, "plan.targets.options": 0, "plan.days": 0, "plan.tips": 0, "plan.grocery": 0, "plan.fastingDay": 0, "plan.eatingOut": 0, swaps: 0 } })
        .sort({ createdAt: -1 }).limit(10000).toArray();
      return docs.map(strip);
    },
    logEvent: async (e) => {
      await (await db()).collection("events").insertOne({ ...e, at: new Date(e.at) });
    },
    listEvents: async ({ email, type, limit = 200 } = {}) => {
      const filter = {};
      if (typeof email === "string") filter.email = email;
      if (typeof type === "string") filter.type = type;
      const docs = await (await db()).collection("events").find(filter).sort({ at: -1 }).limit(limit).toArray();
      return docs.map((d) => ({ ...strip(d), at: d.at instanceof Date ? d.at.toISOString() : d.at }));
    },
  };
}
