/**
 * Upserts the 5 POS books into MongoDB (safe to run on an existing database).
 * Usage: npm run sync-books
 */
import { connectDb, disconnectDb } from "./db";
import { BookModel, CategoryModel } from "./models";
import { getSeedBooks, getSeedCategories } from "./seed-books";

async function syncBooks(): Promise<void> {
  await connectDb();
  const now = new Date().toISOString();
  const books = getSeedBooks(now);

  for (const category of getSeedCategories(now)) {
    await CategoryModel.updateOne({ id: category.id }, { $set: category }, { upsert: true });
  }

  for (const book of books) {
    const existing = await BookModel.findOne({ id: book.id }).lean();
    const payload = {
      ...book,
      createdAt: existing?.createdAt ?? book.createdAt,
      updatedAt: now,
      imagePath: existing?.imagePath,
    };
    await BookModel.updateOne({ id: book.id }, { $set: payload }, { upsert: true });
    console.log(`  ✓ ${book.title} — LRK ${book.price}, qty ${book.quantity}`);
  }

  console.log(`\nSynced ${books.length} books to MongoDB.`);
  await disconnectDb();
}

syncBooks().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
