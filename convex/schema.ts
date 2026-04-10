import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    password: v.string(),
    role: v.string(),
    specialization: v.string(),
    xp: v.number(),
  }).index("by_email", ["email"]),

  tasks: defineTable({
    title: v.string(),
    description: v.string(),
    status: v.string(),
    assignedTo: v.string(),
  }).index("by_assignedTo", ["assignedTo"]),

  messages: defineTable({
    email: v.string(),
    name: v.string(),
    text: v.string(),
    timestamp: v.number(),
  }),
});
