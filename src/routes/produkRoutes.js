const router = require('express').Router();
const ctrl = require('../controllers/produkController');
const parseId = require('../middlewares/parseId');
const { validateProduk, validateProdukPatch, validateProdukQuery} = require('../middlewares/validateProduk');

router.get('/', validateProdukQuery, ctrl.getAll);
router.get('/:id', parseId, ctrl.getById);
router.post('/', validateProduk, ctrl.create);
router.put('/:id', parseId, validateProduk, ctrl.replace);
router.patch('/:id', parseId, validateProdukPatch, ctrl.update);
router.patch('/:id/restore', parseId, ctrl.restore);
router.delete('/:id', parseId, ctrl.remove);
router.delete('/:id/permanent', parseId, ctrl.removePermanent);

module.exports = router;