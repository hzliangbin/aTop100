PYTHON ?= python3
CSV ?= data/wind_a_top100_amount_20261204.csv

.PHONY: install fetch fetch-verified data render video test clean

install:
	npm install
	$(PYTHON) -m pip install -r requirements.txt

fetch:
	$(PYTHON) -m scripts.fetch_sina

fetch-verified:
	$(PYTHON) -m scripts.fetch_sina --verify

data:
	$(PYTHON) -m scripts.build_data --csv $(CSV) --out src/data/top100.json

render:
	$(PYTHON) -m scripts.pipeline --csv $(CSV)

video: render

test: data
	$(PYTHON) -m unittest discover tests -v
	npm test
	npx tsc --noEmit

clean:
	rm -rf out
