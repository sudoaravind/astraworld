.PHONY: run test

run:
	python3 serve.py $(PORT)

test:
	node --test tests/*.test.mjs

.PHONY: sunbird
sunbird:
	mkdir -p web/models
	cp assets/sunbird/Sunbird.glb web/models/sunbird.glb
	$(MAKE) low
	$(MAKE) test

.PHONY: low
low: assets/gardens/node_modules/@napi-rs/canvas/package.json
	node assets/gardens/low.mjs

assets/gardens/node_modules/@napi-rs/canvas/package.json: assets/gardens/package-lock.json
	npm --prefix assets/gardens ci --no-audit --no-fund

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
	$(MAKE) low
	$(MAKE) test

.PHONY: record journey
journey: tools/node_modules/playwright/package.json
	node tools/record.cjs --journey --width $(or $(WIDTH),1920) $(RECORD_FLAGS)

record: tools/node_modules/playwright/package.json
	node tools/record.cjs --note $(or $(SCENES),1) $(RECORD_FLAGS)

tools/node_modules/playwright/package.json: tools/package-lock.json
	npm --prefix tools ci --ignore-scripts --no-audit --no-fund

.PHONY: movie
movie:
	node tools/movie.mjs "$(or $(TAKES),recordings)"

.PHONY: films check-films
films: tools/node_modules/playwright/package.json
	node tools/record.cjs --films $(or $(SCENES),all) --width $(or $(WIDTH),1920) $(RECORD_FLAGS)

check-films:
	NOTE_CHECK_FILMS=1 node --test --test-name-pattern='published films|a fresh save|the quiet route' tests/note-campaign.test.mjs

# Export the artist's saved edits. Regeneration from source is separate
# because it would replace those edits in the .blend files.
BLENDER ?= $(if $(wildcard /Applications/Blender.app/Contents/MacOS/Blender),/Applications/Blender.app/Contents/MacOS/Blender,blender)
MULLAI := assets/story/mullai-b
.PHONY: cast
cast:
	"$(BLENDER)" --factory-startup --background "$(MULLAI)/Mullai-B-greeting.blend" \
		--python-exit-code 1 --python "$(MULLAI)/export_cast.py"

SETS ?= workshop cavern
.PHONY: sets
sets:
	@set -e; for set in $(SETS); do \
		"$(BLENDER)" --background --factory-startup --python-exit-code 1 \
			--python "assets/story/sets/$$set/rebuild.py" -- --export-only; \
	done
