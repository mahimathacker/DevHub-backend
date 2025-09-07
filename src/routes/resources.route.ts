import { Router } from "express";
import { getResources, getResourceById, getLatestResources, getAllResourcesForSitemap } from "../handlers/resources.handler";
import { getResourcesCategories, getResourcesTypes, getResourcesPriceTypes, getResourcesDifficultyLevels, getResourcesLanguages } from "../handlers/reference.handler";

const resourcesRouter = Router();

resourcesRouter.get("/latest", (req, res, next) => {
    getLatestResources(req, res).catch(next);
});

resourcesRouter.get("/sitemap", (req, res, next) => {
    getAllResourcesForSitemap(req, res).catch(next);
});

resourcesRouter.get("/categories", (req, res, next) => {
    getResourcesCategories(req, res).catch(next);
});

resourcesRouter.get("/types", (req, res, next) => {
    getResourcesTypes(req, res).catch(next);
});

resourcesRouter.get("/price", (req, res, next) => {
    getResourcesPriceTypes(req, res).catch(next);
});

resourcesRouter.get("/difficulty-levels", (req, res, next) => {
    getResourcesDifficultyLevels(req, res).catch(next);
});

resourcesRouter.get("/languages", (req, res, next) => {
    getResourcesLanguages(req, res).catch(next);
});

resourcesRouter.get("/", (req, res, next) => {
    getResources(req, res).catch(next);
});



resourcesRouter.get("/:id", (req, res, next) => {
    getResourceById(req, res).catch(next);
});

export default resourcesRouter;
