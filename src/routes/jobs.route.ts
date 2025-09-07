import { Router } from "express";
import { getJobs, getLatestJobs, getJobById, getAllJobsForSitemap } from "../handlers/jobs.handler";
import { getJobCategories, getJobLocations, getJobTypes, getAllCategoryTypes } from "../handlers/reference.handler";
const jobsRouter = Router();

jobsRouter.get("/sitemap", (req, res, next) => {
    getAllJobsForSitemap(req, res).catch(next);
});

jobsRouter.get("/latest", (req, res, next) => {
    getLatestJobs(req, res).catch(next);
});


jobsRouter.get("/getjobcategories", (req, res, next) => {
    getJobCategories(req, res).catch(next);
});

jobsRouter.get("/getjoblocations", (req, res, next) => {
    getJobLocations(req, res).catch(next);
});

jobsRouter.get("/job-types", (req, res, next) => {
    getJobTypes(req, res).catch(next);
});

jobsRouter.get("/category-types", (req, res, next) => {
    getAllCategoryTypes(req, res).catch(next);
});



jobsRouter.get("/", (req, res, next) => {
    getJobs(req, res).catch(next);
});





jobsRouter.get("/:id", (req, res, next) => {
    getJobById(req, res).catch(next);
});

export default jobsRouter;
