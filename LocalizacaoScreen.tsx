import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { buscarCenso, buscarEstados, buscarMunicipios, normalizar, salvarRegistro, Censo, Municipio, NovoRegistro } from '../api';
import { Botao, DetalhesMunicipio, Etiqueta, cartao, cores } from '../ui';

// Pega o GPS, descobre o município no IBGE e salva no backend.
export default function LocalizacaoScreen() {
  const navigation = useNavigation<any>();
  const [dados, setDados] = useState<NovoRegistro | null>(null);
  const [extra, setExtra] = useState<{ municipio: Municipio; censo?: Censo } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState('');
  // Situação atual da permissão de localização (concedida? negada? dá para perguntar de novo?)
  const [permissao, setPermissao] = useState<Location.LocationPermissionResponse | null>(null);
  // Fica `true` quando o usuário foi para as configurações liberar a permissão.
  const foiParaConfiguracoes = useRef(false);

  // Confere a permissão ao abrir a tela e sempre que o app volta para a frente
  // (por exemplo, depois de o usuário liberar a localização nas configurações).
  useEffect(() => {
    verificarPermissao();
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') verificarPermissao();
    });
    return () => assinatura.remove();
  }, []);

  async function verificarPermissao() {
    const resposta = await Location.getForegroundPermissionsAsync();
    setPermissao(resposta);
    // Se ele liberou nas configurações e voltou, já começa a captura sozinho.
    if (resposta.granted && foiParaConfiguracoes.current) {
      foiParaConfiguracoes.current = false;
      capturar();
    }
  }

  function abrirConfiguracoes() {
    foiParaConfiguracoes.current = true;
    Linking.openSettings();
  }

  // Passo 1: permissão -> GPS -> cidade/estado -> códigos do IBGE.
  async function capturar() {
    try {
      setErro('');
      setSalvo(false);
      setDados(null);
      setExtra(null);
      setCarregando(true);

      // 1) Permissão de localização. Se foi negada, o cartão "Localização não permitida"
      //    aparece na tela com o botão para tentar de novo.
      const resposta = await Location.requestForegroundPermissionsAsync();
      setPermissao(resposta);
      if (!resposta.granted) return;

      // 2) Coordenadas do GPS (se o GPS demorar ou falhar, usa a última posição conhecida)
      let posicao: Location.LocationObject | null = null;
      try {
        posicao = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      } catch {
        posicao = await Location.getLastKnownPositionAsync();
      }
      if (!posicao) throw new Error('Não consegui obter o GPS. Ligue a localização do aparelho e tente de novo.');
      const { latitude, longitude } = posicao.coords;

      // 3) Coordenadas -> cidade/estado (geocodificação reversa)
      const [endereco] = await Location.reverseGeocodeAsync({ latitude, longitude });
      const regiao = normalizar(endereco?.region ?? '');
      const candidatos = [endereco?.city, endereco?.subregion, endereco?.district]
        .filter(Boolean)
        .map((nome) => normalizar(nome as string));

      // 4) Procura o estado e o município na API do IBGE para pegar os códigos oficiais
      const estados = await buscarEstados();
      const estado =
        estados.find((e) => normalizar(e.nome) === regiao || normalizar(e.sigla) === regiao) ??
        // Plano B: o nome do estado aparece dentro do texto (começando pelos nomes maiores,
        // para "Mato Grosso do Sul" não ser confundido com "Mato Grosso").
        [...estados].sort((a, b) => b.nome.length - a.nome.length).find((e) => regiao.includes(normalizar(e.nome)));
      if (!estado) throw new Error('Não consegui identificar o seu estado.');

      const municipios = await buscarMunicipios(estado.sigla);
      const municipio = municipios.find((m) => candidatos.includes(normalizar(m.nome)));
      if (!municipio) throw new Error('Não consegui identificar o seu município. Tente de novo em outro local.');

      // 5) Dados extras do Censo (população, área). Se falhar, só não aparecem.
      let censo: Censo | undefined;
      try {
        censo = (await buscarCenso(`N6[${municipio.id}]`))[String(municipio.id)];
      } catch {}

      setExtra({ municipio, censo });
      setDados({
        localizacao: { latitude, longitude },
        ibge: {
          estadoId: estado.id,
          estadoSigla: estado.sigla,
          estadoNome: estado.nome,
          municipioId: municipio.id,
          municipioNome: municipio.nome,
        },
      });
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  // Passo 2: envia para o backend (POST /registros).
  async function salvar() {
    if (!dados) return;
    try {
      setErro('');
      setCarregando(true);
      await salvarRegistro(dados);
      setSalvo(true);
      setDados(null);
      setExtra(null);
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  // A permissão foi negada (e não é só "ainda não perguntamos").
  const negada = !!permissao && !permissao.granted && permissao.status === 'denied';

  return (
    <ScrollView style={styles.tela} contentContainerStyle={{ padding: 16, gap: 16 }}>
      {/* Explicação + botão principal */}
      <View style={[styles.card, { gap: 12 }]}>
        <Ionicons name="navigate-circle-outline" size={40} color={cores.azul} />
        <Text style={styles.titulo}>Onde você está?</Text>
        <Text style={styles.texto}>
          Vamos ler o GPS do seu aparelho, descobrir o município no IBGE e salvar no servidor.
        </Text>
        <Botao titulo="Capturar minha localização" onPress={capturar} desabilitado={carregando} />
      </View>

      {/* Permissão negada: dá para tentar de novo */}
      {negada && (
        <View style={[styles.card, styles.cardAlerta, { gap: 10 }]}>
          <Text style={styles.alertaTitulo}>Localização não permitida</Text>
          {permissao?.canAskAgain ? (
            <>
              <Text style={styles.texto}>
                Parece que a permissão foi negada. Sem ela não dá para saber onde você está, mas você pode permitir agora.
              </Text>
              <Botao titulo="Permitir localização" onPress={capturar} desabilitado={carregando} />
            </>
          ) : (
            <>
              <Text style={styles.texto}>
                O aparelho não deixa o app perguntar de novo. Abra as configurações, entre em Permissões → Localização
                e escolha "Permitir" (ou "Ao usar o app"). Quando você voltar para cá, a captura começa sozinha.
              </Text>
              <Botao titulo="Abrir configurações" onPress={abrirConfiguracoes} />
            </>
          )}
        </View>
      )}

      {carregando && <ActivityIndicator size="large" color={cores.azul} />}

      {/* Outros erros (GPS desligado, município não encontrado, sem internet...) */}
      {!!erro && (
        <View style={styles.card}>
          <Text style={styles.erro}>{erro}</Text>
        </View>
      )}

      {/* Resultado da captura */}
      {dados && extra && (
        <View style={[styles.card, { gap: 8 }]}>
          <Etiqueta texto="Município identificado" />
          <Text style={styles.cidade}>{dados.ibge.municipioNome}</Text>
          <Text style={styles.texto}>
            {dados.ibge.estadoNome} ({dados.ibge.estadoSigla})
          </Text>
          <Text style={styles.coord}>
            {dados.localizacao.latitude.toFixed(5)}, {dados.localizacao.longitude.toFixed(5)}
          </Text>
          <DetalhesMunicipio municipio={extra.municipio} censo={extra.censo} />
          <View style={{ marginTop: 8 }}>
            <Botao titulo="Salvar no servidor" onPress={salvar} desabilitado={carregando} />
          </View>
        </View>
      )}

      {/* Confirmação depois de salvar */}
      {salvo && (
        <View style={[styles.card, styles.cardSucesso, { gap: 12 }]}>
          <Text style={styles.sucesso}>✓ Salvo com sucesso!</Text>
          <Botao titulo="Ver no histórico" secundario onPress={() => navigation.navigate('Histórico')} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  card: { ...cartao },
  cardSucesso: { backgroundColor: cores.sucessoClaro, borderColor: cores.sucesso },
  cardAlerta: { backgroundColor: cores.erroClaro, borderColor: cores.erro },
  titulo: { fontSize: 22, fontWeight: '800', color: cores.texto },
  alertaTitulo: { fontSize: 17, fontWeight: '700', color: cores.erro },
  texto: { fontSize: 15, color: cores.textoClaro, lineHeight: 21 },
  cidade: { fontSize: 26, fontWeight: '800', color: cores.texto },
  coord: { fontSize: 14, color: cores.textoClaro, fontVariant: ['tabular-nums'], marginBottom: 8 },
  erro: { color: cores.erro, fontSize: 15, lineHeight: 21 },
  sucesso: { color: cores.sucesso, fontSize: 18, fontWeight: '700' },
});