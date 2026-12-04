import { randomUUID } from "node:crypto";

export function createStore() {
  const tasks = new Map();

  for (const seed of [
    { title: "Read the Node.js runtime chapter", done: true },
    { title: "Build the bare node:http server", done: false },
  ]) {
    const task = { id: randomUUID(), title: seed.title, done: seed.done, createdAt: new Date().toISOString() };
    tasks.set(task.id, task);
  }

  return {
    list() {
      return [...tasks.values()];
    },
    create({ title }) {
      const task = { id: randomUUID(), title, done: false, createdAt: new Date().toISOString() };
      tasks.set(task.id, task);
      return task;
    },
  };
}
