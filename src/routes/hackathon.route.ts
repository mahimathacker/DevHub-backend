import { Router } from "express";
import { getAllHackathons, getHackathonById, getActiveHackathons, getAllHackathonsForSitemap, getAllActiveHackathons } from "../handlers/hackathon.handler";
import { getLocations, getCategories, getStatuses } from "../handlers/reference.handler";
const hackathonRouter = Router();



hackathonRouter.get("/active", (req, res, next) => {
    getActiveHackathons(req, res).catch(next);
});
hackathonRouter.get("/sitemap", (req, res, next) => {
    getAllHackathonsForSitemap(req, res).catch(next);
});

// Reference data routes should come before :id route
hackathonRouter.get("/getlocation", (req, res, next) => {
    getLocations(req, res).catch(next);
});

hackathonRouter.get("/getcategory", (req, res, next) => {
    getCategories(req, res).catch(next);
});

hackathonRouter.get("/getstatus", (req, res, next) => {
    getStatuses(req, res).catch(next);
});

hackathonRouter.get("/all-active", (req, res, next) => {
    getAllActiveHackathons(req, res).catch(next);
});
hackathonRouter.get("/", (req, res, next) => {
    getAllHackathons(req, res).catch(next);
});
// :id route should be last
hackathonRouter.get("/:id", (req, res, next) => {
    getHackathonById(req, res).catch(next);
});

export default hackathonRouter;