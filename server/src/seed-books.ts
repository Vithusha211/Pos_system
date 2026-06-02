import type { Book, Category } from "./types";

/** Book inventory matching the POS (LRK prices). */
export function getSeedBooks(now: string): Book[] {
  return [
    {
      id: "b1",
      title: "The Great Gatsby",
      author: "F. Scott Fitzgerald",
      category: "Fiction",
      price: 1200,
      quantity: 37,
      isbn: "9780743273565",
      publisher: "Scribner",
      lowStockThreshold: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "b2",
      title: "Clean Code",
      author: "Robert C. Martin",
      category: "Technology",
      price: 3900,
      quantity: 10,
      isbn: "9780132350884",
      publisher: "Prentice Hall",
      lowStockThreshold: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "b3",
      title: "Sapiens",
      author: "Yuval Noah Harari",
      category: "Non-Fiction",
      price: 1800,
      quantity: 20,
      isbn: "9780062316097",
      publisher: "Harper",
      lowStockThreshold: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "b4",
      title: "Harry Potter",
      author: "J.K. Rowling",
      category: "Fiction",
      price: 2500,
      quantity: 47,
      isbn: "978-3-16-148410-0",
      publisher: "Penguin Books",
      lowStockThreshold: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "b5",
      title: "Diary of a Wimpy Kid",
      author: "Jeff Kinney",
      category: "comedy",
      price: 1200,
      quantity: 4,
      isbn: "978-3-16-148410-1",
      publisher: "Jeff Kinney",
      lowStockThreshold: 5,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function getSeedCategories(now: string): Category[] {
  return [
    { id: "cat1", name: "Fiction", description: "Novels and literary fiction", createdAt: now },
    { id: "cat2", name: "Technology", description: "Programming and tech books", createdAt: now },
    {
      id: "cat3",
      name: "Non-Fiction",
      description: "History, science, and general non-fiction",
      createdAt: now,
    },
    { id: "cat4", name: "Children", description: "Books for young readers", createdAt: now },
    { id: "cat5", name: "comedy", description: "Humor and comedy books", createdAt: now },
  ];
}
