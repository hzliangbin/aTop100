PYTHON ?= python3
CSV ?= data/wind_a_top100_amount_20261204.csv
PROVINCE_CSV ?= data/wind_all_a_shares_20261213.csv
AS_OF ?= 2026-12-13

.PHONY: install fetch fetch-verified data render video province-data province-render province-video json test clean

install:
	npm install
	$(PYTHON) -m pip install -r requirements.txt

fetch:
	$(PYTHON) -m scripts.fetch_sina

fetch-verified:
	$(PYTHON) -m scripts.fetch_sina --verify

data:
	$(PYTHON) -m scripts.build_data --csv $(CSV) --out src/data/top100.json

# Both compositions share the Remotion entry, so any render needs both
# generated JSON files even when only one composition is rendered.
json: data province-data

render: json
	$(PYTHON) -m scripts.pipeline --csv $(CSV)

video: render

province-data:
	$(PYTHON) -m scripts.build_province_data --csv $(PROVINCE_CSV) --out src/data/province_race.json --as-of $(AS_OF)

province-render: json
	$(PYTHON) -m scripts.province_pipeline --csv $(PROVINCE_CSV) --as-of $(AS_OF)

province-video: province-render

test: json
	$(PYTHON) -m unittest discover tests -v
	npm test
	npx tsc --noEmit

clean:
	rm -rf out
