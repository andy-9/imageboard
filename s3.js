const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const fs = require("fs");
const { exec } = require('child_process');

let fileSecrets = {};
try {
    fileSecrets = require("./secrets"); // optional local/server file, git-ignored
} catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") {
        throw error;
    }
}

// Environment variables (or .env) take precedence over secrets.json.
const secrets = {
    AWS_KEY: process.env.AWS_KEY || fileSecrets.AWS_KEY,
    AWS_SECRET: process.env.AWS_SECRET || fileSecrets.AWS_SECRET,
};

const s3 = new S3Client({
    region: process.env.AWS_REGION || "eu-central-1",
    credentials: {
        accessKeyId: secrets.AWS_KEY,
        secretAccessKey: secrets.AWS_SECRET,
    },
});

exports.upload = (req, res, next) => {
    if (!req.file) {
        console.log("req.file isn't there");
        return res.sendStatus(500);
    }
    if (process.env.NODE_ENV == "production") {
        exec('mail -s "Upload von neuem Bild" info@andreashechler.com < /dev/null')
    }
    const { filename, mimetype, size, path } = req.file;

    const promise = s3.send(
        new PutObjectCommand({
            Bucket: "imageboard23",
            ACL: "public-read", // ACL public-read: once the file is uploaded anyone can see the file
            Key: filename,
            Body: fs.createReadStream(path), // stream file to amazon
            ContentType: mimetype, // type of file
            ContentLength: size,
        })
    );

    promise
        .then(() => {
            next();
            fs.unlink(path, () => { }); // keeps uploads clean, is optional
        })
        .catch((err) => {
            console.log("error in upload put object in s3.js:", err);
            res.sendStatus(500);
        });
};
