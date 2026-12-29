const { httpError, text, cleanMedicines } = require('../utils/helpers.js');

/**
 * @desc    Create a new Prescription Template
 * @route   POST /api/prescription-templates
 * @access  Private (Doctor, Admin)
 */
exports.createTemplate = async (req, res, next) => {
  try {
    const name = text(req.body?.name);
    if (!name) throw httpError('Template name is required');
    const template = await req.tenantDB.model('PrescriptionTemplate').create({
      name,
      medicines: cleanMedicines(req.body.medicines),
      tenantId: req.user.tenantId,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'Template created successfully', data: template });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all Prescription Templates
 * @route   GET /api/prescription-templates
 * @access  Private (Doctor, Admin)
 */
exports.getTemplates = async (req, res, next) => {
  try {
    const templates = await req.tenantDB
      .model('PrescriptionTemplate')
      .find({ tenantId: req.user.tenantId })
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: templates.length, data: templates });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a Prescription Template
 * @route   DELETE /api/prescription-templates/:id
 * @access  Private (Doctor, Admin)
 */
exports.deleteTemplate = async (req, res, next) => {
  try {
    const template = await req.tenantDB
      .model('PrescriptionTemplate')
      .findOneAndDelete({ _id: req.params.id, tenantId: req.user.tenantId });
    if (!template) throw httpError('Template not found', 404);
    res.status(200).json({ success: true, message: 'Template deleted successfully' });
  } catch (error) {
    next(error);
  }
};
