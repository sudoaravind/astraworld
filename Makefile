.PHONY: run test

run:
	python3 serve.py $(PORT)

test:
	node --test tests/*.test.mjs

.PHONY: sunbird
sunbird:
	mkdir -p web/models
	cp assets/sunbird/Sunbird.glb web/models/sunbird.glb
	$(MAKE) test

.PHONY: precinct
precinct:
	mkdir -p web/models/temple-precinct
	cp assets/temple-precinct/models/*.glb web/models/temple-precinct/

.PHONY: temple gardens
temple: precinct
	mkdir -p web/models web/paint
	cp assets/chola-temple/pigment/temple-paint-far.glb web/models/lotus-court.glb
	cp assets/chola-temple/pigment/temple-paint.glb web/models/lotus-court-close.glb
	cp assets/chola-temple/map/court-garden.glb web/models/court-garden.glb
	cp assets/chola-temple/map/monsoon.webp web/paint/monsoon.webp

.PHONY: palace
palace:
	mkdir -p web/models
	cp assets/royal-palace/export/Palace-skyline.glb web/models/royal-palace.glb
	cp assets/royal-palace/export/Palace.glb web/models/royal-palace-close.glb

.PHONY: market
market:
	mkdir -p web/models
	cp assets/river-market/exports/Egret-skyline.glb web/models/river-market.glb
	cp assets/river-market/exports/Egret.glb web/models/river-market-close.glb

.PHONY: village
village:
	mkdir -p web/models/south-village
	cp assets/south-village/models/*.glb web/models/south-village/

.PHONY: crossings
crossings:
	mkdir -p web/models/garden-crossings
	cp assets/garden-crossings/*.glb web/models/garden-crossings/

.PHONY: pavilion
pavilion:
	mkdir -p web/models
	cp assets/queens-pavilion/Reedwater-skyline.glb web/models/queens-pavilion.glb
	cp assets/queens-pavilion/Reedwater.glb web/models/queens-pavilion-close.glb

gardens: crossings temple market village palace pavilion
	cd assets/gardens && npm run build
	cp assets/pink-tree/Kadali.glb web/models/kadali.glb
	$(MAKE) test
