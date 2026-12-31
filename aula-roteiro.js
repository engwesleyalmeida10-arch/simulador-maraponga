// roteiro da aula (gerado por aula_txt.py): t = título, v = variação do trajeto, s = início, p = [fala, até onde anda, câmera, opções]
const ROTEIRO = [
{"t": "Visão geral", "v": "trem alca frente", "s": 0, "p": [["a000", 0, "geral", {}], ["a001", 0, "geral", {}], ["a002", 0, "geral", {}], ["a003", 0, "geral", {}]]},
{"t": "Antes de sair", "v": "trem alca frente", "s": 0, "p": [["a010", 0, "sai", {}], ["a011", 0, "dentro", {}], ["a012", 0, "dentro", {"seta": -1}], ["a013", 16, "sai", {"seta": -1, "esp": 3.6}]]},
{"t": "Primeira parada obrigatória", "v": "trem alca frente", "s": 16, "p": [["a020", 25, "alto", {"seta": 1, "carro": ["P0", "P0"]}], ["a021", "P0-6.8", "alto", {"seta": 1, "carro": ["P0", "P0"]}], ["a022", "P0", "alto", {"seta": 1, "esp": 1.4, "carro": ["P0", "P0+70"]}], ["a023", "P0", "dentro", {"seta": 1}], ["a024", 64, "alto", {"seta": 1}]]},
{"t": "Via principal", "v": "trem alca frente", "s": 64, "p": [["a030", 112, "alto", {}], ["a031", 150, "dentro", {}]]},
{"t": "Semáforo: virar à esquerda", "v": "trem alca frente", "s": 150, "p": [["a040", 178, "alto", {}], ["a041", 196, "dentro", {"seta": -1}], ["a042", 206, "dentro", {"seta": -1, "olha": "retro"}], ["a043", 248, "alto", {"seta": -1}], ["a044", "S0", "segue", {"seta": -1}], ["a045", 322, "alto", {"seta": -1, "luz": 1, "esp": 2.6}]]},
{"t": "Semáforo: seguir em frente", "v": "reto alca frente", "s": 205, "p": [["a050", 250, "alto", {}], ["a051", "S0", "segue", {}], ["a052", 336, "alto", {"luz": 1, "esp": 1.6}]]},
{"t": "Entroncamento à esquerda", "v": "curto alca frente", "s": 310, "p": [["a060", 362, "alto", {}], ["a061", 424, "segue", {"seta": -1}], ["a062", "P1", "dentro", {"seta": -1}], ["a063", 482, "alto", {"seta": -1}]]},
{"t": "Interseção à esquerda", "v": "curto inter frente", "s": 345, "p": [["a070", 412, "alto", {}], ["a071", "P1", "segue", {"seta": -1}], ["a072", 476, "alto", {"seta": -1}]]},
{"t": "Interseção à direita", "v": "trem alca frente", "s": 400, "p": [["a080", "P1", "dentro", {"seta": 1}], ["a081", 482, "alto", {"seta": 1}]]},
{"t": "Passagem de nível", "v": "trem alca frente", "s": 482, "p": [["a090", 518, "alto", {}], ["a091", "X0-15", "alto", {"carro": ["X0", "X0"]}], ["a092", "X0", "segue", {"esp": 1.8, "carro": ["X0", "X0+90"]}], ["a093", "X0", "dentro", {"olha": "lados", "dur": 5}], ["a094", 592, "segue", {"esp": 1}]]},
{"t": "De volta ao semáforo", "v": "trem alca frente", "s": 592, "p": [["a100", 636, "alto", {}], ["a101", "S1", "segue", {"seta": 1}], ["a102", 704, "alto", {"seta": 1, "luz": 1.3, "esp": 1.7}], ["a103", 742, "segue", {}]]},
{"t": "Via de ligação", "v": "trem alca frente", "s": 850, "p": [["a110", 876, "alto", {}], ["a111", 938, "segue", {"seta": -1}], ["a112", "P3", "dentro", {"seta": 1}], ["a113", 1062, "alto", {"seta": 1}]]},
{"t": "Faixa de pedestre e última parada", "v": "trem alca frente", "s": 1062, "p": [["a120", 1140, "alto", {}], ["a121", 1186.5, "segue", {"ped": [0, 0.45]}], ["a122", 1186.5, "dentro", {"ped": [0.45, 1]}], ["a123", 1186.5, "alto", {"carro": ["P4", "P4"]}], ["a124", "P4", "segue", {"seta": -1, "esp": 1.6, "carro": ["P4", "fim"]}]]},
{"t": "Estacionar de frente", "v": "trem alca frente", "s": "P4", "p": [["a130", 1209, "alto", {"seta": -1, "esp": 0.8}], ["a131", "fim", "alto", {}], ["a132", "fim", "vagaF", {}]]},
{"t": "Estacionar de ré", "v": "trem alca re", "s": "P4", "p": [["a140", 1231, "alto", {"seta": -1, "esp": 0.8}], ["a141", "fim", "vaga", {"seta": 1}], ["a142", "re", "vaga", {"seta": 1, "dur": 9}], ["a143", "re", "vaga", {}]]},
{"t": "Para lembrar", "v": "trem alca frente", "s": 0, "p": [["a150", 0, "geral", {}], ["a151", 0, "geral", {}], ["a152", 0, "geral", {}], ["a153", 0, "geral", {}]]}
];
