const request = require("supertest");

// The routes are tested without PostgreSQL or AWS: both modules are replaced
// by Jest mocks so `npm test` runs anywhere.
jest.mock("./db.js");
jest.mock("./s3.js");

const app = require("./index");
const db = require("./db.js");

const createdAt = new Date("2020-01-01T12:00:00Z");

beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});

    db.getInfoAndImage.mockResolvedValue([
        {
            id: 1,
            url: "https://placehold.co/600x400/png",
            username: "ci",
            title: "CI smoke test",
            description: "Seeded for CI",
            created_at: createdAt,
        },
    ]);
    db.getMoreImages.mockResolvedValue([]);
    db.getModalInfo.mockResolvedValue({
        id: 1,
        url: "https://placehold.co/600x400/png",
        username: "ci",
        title: "CI smoke test",
        description: "Seeded for CI",
        created_at: createdAt,
    });
    db.getComments.mockResolvedValue([
        {
            id: 1,
            username: "first",
            comment: "first comment",
            image_id: 1,
            created_at: createdAt,
        },
        {
            id: 2,
            username: "second",
            comment: "second comment",
            image_id: 1,
            created_at: createdAt,
        },
    ]);
    db.insertCurrentComment.mockResolvedValue({
        rows: [
            {
                id: 1,
                username: "ci",
                comment: "hello from CI",
                image_id: 1,
                created_at: createdAt,
            },
        ],
    });
    db.deleteComments.mockResolvedValue({ rowCount: 1 });
    db.deleteImage.mockResolvedValue({ rowCount: 1 });
});

describe("static site", () => {
    test("GET / serves the imageboard page", async () => {
        const res = await request(app).get("/");

        expect(res.status).toBe(200);
        expect(res.text).toContain("<title>Imageboard</title>");
    });

    test("unknown routes return 404", async () => {
        const res = await request(app).get("/this-route-does-not-exist");

        expect(res.status).toBe(404);
    });
});

describe("GET /images", () => {
    test("returns the latest images", async () => {
        const res = await request(app).get("/images");

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].title).toBe("CI smoke test");
        expect(db.getInfoAndImage).toHaveBeenCalledTimes(1);
    });
});

describe("POST /load-more", () => {
    test("returns older images for the given id", async () => {
        const res = await request(app).post("/load-more").send({ lastId: 1 });

        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
        expect(db.getMoreImages).toHaveBeenCalledWith(1);
    });
});

describe("GET /modal-id/:id", () => {
    test("returns the image and its comments with formatted dates", async () => {
        const res = await request(app).get("/modal-id/1");

        expect(res.status).toBe(200);
        expect(res.body[0].title).toBe("CI smoke test");
        expect(res.body[0].created_at).toContain("January");
        // Comments are returned newest first.
        expect(res.body[1].map((comment) => comment.id)).toEqual([2, 1]);
        expect(db.getModalInfo).toHaveBeenCalledWith("1");
        expect(db.getComments).toHaveBeenCalledWith("1");
    });
});

describe("POST /comment", () => {
    test("stores a comment and returns it", async () => {
        const res = await request(app).post("/comment").send({
            username: "ci",
            comment: "hello from CI",
            image_id: 1,
        });

        expect(res.status).toBe(200);
        expect(res.body.userProp.username).toBe("ci");
        expect(res.body.userProp.comment).toBe("hello from CI");
        expect(res.body.userProp.created_at).toContain("January");
        expect(db.insertCurrentComment).toHaveBeenCalledWith(
            "ci",
            "hello from CI",
            1
        );
    });
});

describe("POST /delete", () => {
    test("deletes the image and its comments", async () => {
        const res = await request(app).post("/delete").send({ id: 1 });

        expect(res.status).toBe(200);
        expect(db.deleteComments).toHaveBeenCalledWith(1);
        expect(db.deleteImage).toHaveBeenCalledWith(1);
    });
});
