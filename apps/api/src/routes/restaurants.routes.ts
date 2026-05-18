import { Router, type IRouter } from "express";
import { NearbyRestaurantsQuerySchema } from "@virido/shared";

import { fetchGooglePhoto, getNearbyRestaurants } from "../services/restaurants.service.js";

export const restaurantsRouter: IRouter = Router();

restaurantsRouter.get("/nearby", async (req, res, next) => {
  try {
    const query = NearbyRestaurantsQuerySchema.parse(req.query);
    const result = await getNearbyRestaurants(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

restaurantsRouter.get("/photo", async (req, res, next) => {
  try {
    const name = typeof req.query.name === "string" ? req.query.name : "";
    if (!name.startsWith("places/")) {
      res.status(400).json({ error: "Invalid photo name" });
      return;
    }
    const photo = await fetchGooglePhoto(name);
    res.setHeader("Content-Type", photo.contentType);
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.send(photo.bytes);
  } catch (err) {
    next(err);
  }
});
