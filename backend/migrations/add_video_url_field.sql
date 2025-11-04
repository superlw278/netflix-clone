-- 添加视频URL字段到movies表
ALTER TABLE movies ADD COLUMN video_url VARCHAR(500) AFTER backdrop_url;

-- 为现有数据添加示例腾讯COS视频URL（仅用于测试）
UPDATE movies SET video_url = 'https://example-cos.ap-chengdu.myqcloud.com/sample-videos/video1.mp4' WHERE id = 1;
UPDATE movies SET video_url = 'https://example-cos.ap-chengdu.myqcloud.com/sample-videos/video2.mp4' WHERE id = 2;
UPDATE movies SET video_url = 'https://example-cos.ap-chengdu.myqcloud.com/sample-videos/video3.mp4' WHERE id = 3;
UPDATE movies SET video_url = 'https://example-cos.ap-chengdu.myqcloud.com/sample-videos/video4.mp4' WHERE id = 4;
UPDATE movies SET video_url = 'https://example-cos.ap-chengdu.myqcloud.com/sample-videos/video5.mp4' WHERE id = 5;