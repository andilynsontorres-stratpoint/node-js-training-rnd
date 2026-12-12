import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { config } from "../config.ts";

const SAFE_ID = /^[\w-]{1,128}$/;

export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.header(config.REQUEST_ID_HEADER);
  const id = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
  res.locals.requestId = id;
  res.setHeader(config.REQUEST_ID_HEADER, id);
  next();
};
