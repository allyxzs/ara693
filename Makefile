.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara693 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara693 demo

grafico:
	./bin/ara693 grafico > assets/grafico.svg

serve:
	./bin/ara693 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara693 grafico > /tmp/ara693-grafico-check.svg
	diff assets/grafico.svg /tmp/ara693-grafico-check.svg
	./bin/ara693 demo > /dev/null
	./bin/ara693 fila exemplo/estudo.json --inicio 19:00 > /dev/null
	./bin/ara693 revisar exemplo/estudo.json --notas mat-01=5,bio-01=3,ing-03=2 > /dev/null
	./bin/ara693 previsao exemplo/estudo.json > /dev/null

clean:
	rm -rf node_modules dist
