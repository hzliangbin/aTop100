PYTHON ?= python3
BCR_PYTHON ?= .venv-bcr/bin/python
BCR_ARGS ?=
CSV ?= data/wind_a_top100_amount_20261204.csv
PROVINCE_CSV ?= data/wind_all_a_shares_20261213.csv
AS_OF ?= 2026-12-13
NEV_CSV ?= data/province_nev_penetration_2026_1_9_31province.csv
NEV_AS_OF ?= 2026-12-20

.PHONY: install fetch fetch-verified data render video province-data province-render province-video market-cap-data market-cap-render market-cap-video nev-data nev-render nev-video nev-reveal-render nev-reveal-video bcr-install bcr-province bcr-market-cap json test clean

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
json: data province-data market-cap-data nev-data

render: json
	$(PYTHON) -m scripts.pipeline --csv $(CSV)

video: render

province-data:
	$(PYTHON) -m scripts.build_province_data --csv $(PROVINCE_CSV) --out src/data/province_race.json --as-of $(AS_OF)

province-render: json
	$(PYTHON) -m scripts.province_pipeline --csv $(PROVINCE_CSV) --as-of $(AS_OF)

province-video: province-render

market-cap-data:
	$(PYTHON) -m scripts.build_market_cap_race_data

market-cap-render: json
	$(PYTHON) -m scripts.market_cap_race_pipeline

market-cap-video: market-cap-render

nev-data:
	$(PYTHON) -m scripts.build_nev_ranking_data --csv $(NEV_CSV) --out src/data/nev_ranking.json

nev-render: json
	$(PYTHON) -m scripts.nev_ranking_pipeline --csv $(NEV_CSV) --as-of $(NEV_AS_OF)

nev-video: nev-render

nev-reveal-render: json
	$(PYTHON) -m scripts.nev_ranking_pipeline --composition NevReveal --csv $(NEV_CSV) --as-of $(NEV_AS_OF)

nev-reveal-video: nev-reveal-render

bcr-install:
	$(PYTHON) -m venv .venv-bcr
	$(BCR_PYTHON) -m pip install -r requirements-bcr.txt

bcr-province: province-data
	$(BCR_PYTHON) -m scripts.bcr_province $(BCR_ARGS)

bcr-market-cap: market-cap-data
	$(BCR_PYTHON) -m scripts.bcr_market_cap $(BCR_ARGS)

test: json
	$(PYTHON) -m unittest discover tests -v
	npm test
	npx tsc --noEmit

clean:
	rm -rf out
