import { InferSelectModel } from "drizzle-orm";
import { LocationsTable } from "./migrations/003-create-locations";
import { CategoryTable } from "./migrations/002-create-categories-table";
import { HackathonStatusTable } from "./migrations/004-create-hackathon-status-table";
import { HackathonBlockchainTable } from "./migrations/001-create-hackathons-blockchain-table";
import { JobsTable } from "./migrations/005-create-jobs-table";
import { JobTypeTable } from "./migrations/006-create-job-type-table";
import { CategoryTypeTable } from "./migrations/007-create-category-type-table";
import { ResourcesTypesTable } from "./migrations/012-create-resources-types-table";
import { LearningResourcesTable } from "./migrations/008-create-learning-resources-table.ts-table";
import { PriceTable } from "./migrations/010-create-price-table";
import { DifficultyLevelTable } from "./migrations/011-create-difficulty-level-table";
import { LanguagesTable } from "./migrations/009-create-languages-table";
import { CommentsTable } from "./migrations/013-create-comments-table";
import { ModulesTypesTable } from "./migrations/014-create-modules-types-table";
import { UsersTable } from "./migrations/017-create-users-table";
import { ProfilesTable } from "./migrations/018-create-profiles-table";
import { QACategoriesTable } from "./migrations/019-create-qa-categories-table";
import { QuestionsTable } from "./migrations/020-create-questions-table";
import { AnswersTable } from "./migrations/021-create-answers-table";
import { TagsTable } from "./migrations/024-create-tags-table";
import { QuestionTagsTable } from "./migrations/025-create-question-tags-table"; 

export type Locations = InferSelectModel<typeof LocationsTable>;
export type Category = InferSelectModel<typeof CategoryTable>;
export type HackathonStatus = InferSelectModel<typeof HackathonStatusTable>;
export type HackathonBlockchain = InferSelectModel<typeof HackathonBlockchainTable>;
export type Jobs = InferSelectModel<typeof JobsTable>;
export type JobType = InferSelectModel<typeof JobTypeTable>;
export type JobCategory = InferSelectModel<typeof CategoryTypeTable>;
export type Resources = InferSelectModel<typeof LearningResourcesTable>;
export type ResourcesTypes = InferSelectModel<typeof ResourcesTypesTable>;
export type Price = InferSelectModel<typeof PriceTable>;
export type DifficultyLevel = InferSelectModel<typeof DifficultyLevelTable>;
export type Languages = InferSelectModel<typeof LanguagesTable>;
export type Comments = InferSelectModel<typeof CommentsTable>;
export type ModulesTypes = InferSelectModel<typeof ModulesTypesTable>;
export type Users = InferSelectModel<typeof UsersTable>;
export type Profiles = InferSelectModel<typeof ProfilesTable>;
export type QACategory = InferSelectModel<typeof QACategoriesTable>;
export type Questions = InferSelectModel<typeof QuestionsTable>;
export type Answers = InferSelectModel<typeof AnswersTable>;
export type Tags = InferSelectModel<typeof TagsTable>;
export type QuestionTags = InferSelectModel<typeof QuestionTagsTable>; 

export const schema = {
    locations: LocationsTable,
    categories: CategoryTable,
    hackathonStatus: HackathonStatusTable,
    hackathonBlockchain: HackathonBlockchainTable,
    jobs: JobsTable,
    jobType: JobTypeTable,
    jobCategory: CategoryTypeTable,
    resources: LearningResourcesTable,
    resourcesTypes: ResourcesTypesTable,
    price: PriceTable,
    difficultyLevel: DifficultyLevelTable,
    languages: LanguagesTable,
    comments: CommentsTable,
    modulesTypes: ModulesTypesTable,
    users: UsersTable,
    profiles: ProfilesTable,
    qaCategories: QACategoriesTable,
    questions: QuestionsTable,
    answers: AnswersTable,
    tags: TagsTable,
    questionTags: QuestionTagsTable
}
export type SchemaTypes = {
    locations: Locations,
    categories: Category,
    hackathonStatus: HackathonStatus,
    hackathonBlockchain: HackathonBlockchain,
    jobs: Jobs,
    jobType: JobType,
    jobCategory: JobCategory,
    resources: Resources,
    resourcesTypes: ResourcesTypes,
    price: Price,
    difficultyLevel: DifficultyLevel,
    languages: Languages,
    comments: Comments,
    modulesTypes: ModulesTypes,
    users: Users,
    profiles: Profiles,
    qaCategories: QACategory,
    questions: Questions,
    answers: Answers,
    tags: Tags,
    questionTags: QuestionTags
}


export type Schema = typeof schema;