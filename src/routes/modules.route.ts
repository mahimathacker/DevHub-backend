import { Router } from "express";
import { getModulesTypes } from "../handlers/modules-type.handler";

const modulesRouter = Router();

modulesRouter.get('/types', (req, res, next) => {
    getModulesTypes(req, res).catch(next);
})

export default modulesRouter;
