const FAQ = require('../models/FAQ');

// Get all FAQs (for public/admin with generic handling)
exports.getAllFAQs = async (req, res) => {
    try {
        const { publicOnly } = req.query;
        const where = {};
        if (publicOnly === 'true') {
            where.isActive = true;
        }

        const faqs = await FAQ.findAll({
            where,
            order: [['order', 'ASC'], ['createdAt', 'ASC']]
        });
        res.json(faqs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Create new FAQ
exports.createFAQ = async (req, res) => {
    try {
        const { question, answer, order, isActive } = req.body;
        const newFAQ = await FAQ.create({ question, answer, order, isActive });
        res.json(newFAQ);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Update FAQ
exports.updateFAQ = async (req, res) => {
    try {
        const { id } = req.params;
        const { question, answer, order, isActive } = req.body;

        await FAQ.update(
            { question, answer, order, isActive },
            { where: { id } }
        );

        res.json({ message: 'FAQ updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Delete FAQ
exports.deleteFAQ = async (req, res) => {
    try {
        const { id } = req.params;
        await FAQ.destroy({ where: { id } });
        res.json({ message: 'FAQ deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};
