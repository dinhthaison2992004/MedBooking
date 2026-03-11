require('dotenv').config();
const { sequelize } = require('./config/database');
const FAQ = require('./models/FAQ');

const seedFAQs = async () => {
    try {
        await sequelize.authenticate();
        console.log('Connected to DB.');

        const count = await FAQ.count();
        if (count === 0) {
            console.log('Seeding MedBooking FAQs...');
            await FAQ.bulkCreate([
                {
                    question: 'Đặt lịch khám thế nào?',
                    answer: 'Để đặt lịch, bạn vào trang chủ, chọn "Đặt lịch khám", sau đó chọn Bác sĩ và khung giờ mong muốn.',
                    order: 1,
                    isActive: true
                },
                {
                    question: 'Giá gói xét nghiệm?',
                    answer: 'Chúng tôi có các gói xét nghiệm từ cơ bản (200k) đến nâng cao (2 triệu). Bạn có thể xem chi tiết tại mục "Gói xét nghiệm".',
                    order: 2,
                    isActive: true
                },
                {
                    question: 'Giờ làm việc?',
                    answer: 'MedBooking hỗ trợ đặt lịch 24/7. Các phòng khám đối tác thường làm việc từ 7:00 - 17:00 hàng ngày.',
                    order: 3,
                    isActive: true
                }
            ]);
            console.log('FAQs seeded successfully!');
        } else {
            console.log('FAQs already exist. Skipping seed.');
        }
    } catch (error) {
        console.error('Error seeding FAQs:', error);
    } finally {
        process.exit();
    }
};

seedFAQs();
