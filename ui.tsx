import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Censo, Municipio } from './api';

// Cores usadas em todas as telas.
export const cores = {
  azul: '#0b4f8a',
  azulClaro: '#e5eff8',
  fundo: '#f2f5f9',
  card: '#ffffff',
  texto: '#1b2430',
  textoClaro: '#5b6675',
  borda: '#dde2ea',
  erro: '#b42318',
  erroClaro: '#fdecea',
  sucesso: '#1a7f4b',
  sucessoClaro: '#e3f4ea',
};

// Estilo de "cartão" (caixa branca com borda arredondada), reaproveitado nas telas.
export const cartao = {
  backgroundColor: cores.card,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: cores.borda,
  padding: 16,
} as const;

// Formata números no padrão brasileiro: 1234567 -> "1.234.567".
export const formatar = (n: number, casas = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });

// Versão curta para listas: 9058931 -> "9,1 mi".
export const abreviar = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace('.', ',')} mi` : formatar(n);

// Botão padrão. Com `secundario`, fica com fundo claro.
export function Botao({
  titulo,
  onPress,
  desabilitado,
  secundario,
}: {
  titulo: string;
  onPress: () => void;
  desabilitado?: boolean;
  secundario?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.botao,
        secundario && styles.botaoSecundario,
        (pressed || desabilitado) && { opacity: 0.6 },
      ]}
    >
      <Text style={[styles.botaoTexto, secundario && { color: cores.azul }]}>{titulo}</Text>
    </Pressable>
  );
}

// Pequena etiqueta (ex.: "PE", "Nordeste").
export function Etiqueta({ texto }: { texto: string }) {
  return (
    <View style={styles.etiqueta}>
      <Text style={styles.etiquetaTexto}>{texto}</Text>
    </View>
  );
}

// Botão de opção (ex.: "A–Z" / "Mais populosos"). `ativo` destaca a opção escolhida.
export function Opcao({ titulo, ativo, onPress }: { titulo: string; ativo: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.opcao, ativo && styles.opcaoAtiva]} accessibilityRole="button">
      <Text style={[styles.opcaoTexto, ativo && { color: '#fff' }]}>{titulo}</Text>
    </Pressable>
  );
}

// Número grande com um rótulo embaixo (usado no resumo do estado).
export function Estatistica({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <View style={styles.estatistica}>
      <Text style={styles.estatisticaValor}>{valor}</Text>
      <Text style={styles.estatisticaRotulo}>{rotulo}</Text>
    </View>
  );
}

// Uma linha "rótulo ... valor". Não aparece se não tiver valor.
export function Linha({ rotulo, valor }: { rotulo: string; valor?: string }) {
  if (!valor) return null;
  return (
    <View style={styles.linha}>
      <Text style={styles.linhaRotulo}>{rotulo}</Text>
      <Text style={styles.linhaValor}>{valor}</Text>
    </View>
  );
}

// Detalhes de um município: divisões territoriais + dados do Censo 2022.
export function DetalhesMunicipio({ municipio, censo }: { municipio: Municipio; censo?: Censo }) {
  const densidade = censo?.populacao && censo?.area ? censo.populacao / censo.area : undefined;
  return (
    <View>
      <Linha rotulo="Microrregião" valor={municipio.microrregiao?.nome} />
      <Linha rotulo="Mesorregião" valor={municipio.microrregiao?.mesorregiao?.nome} />
      <Linha rotulo="Região imediata" valor={municipio['regiao-imediata']?.nome} />
      <Linha rotulo="Região intermediária" valor={municipio['regiao-imediata']?.['regiao-intermediaria']?.nome} />
      <Linha
        rotulo="População (Censo 2022)"
        valor={censo?.populacao !== undefined ? `${formatar(censo.populacao)} habitantes` : undefined}
      />
      <Linha rotulo="Área" valor={censo?.area !== undefined ? `${formatar(censo.area, 1)} km²` : undefined} />
      <Linha rotulo="Densidade" valor={densidade !== undefined ? `${formatar(densidade, 1)} hab/km²` : undefined} />
      <Linha rotulo="Código IBGE" valor={String(municipio.id)} />
    </View>
  );
}

// Mostra o estado da tela: carregando, erro (com "Tentar de novo") ou vazio.
export function Aviso({
  carregando,
  erro,
  vazio,
  aoTentarDeNovo,
}: {
  carregando?: boolean;
  erro?: string;
  vazio?: string;
  aoTentarDeNovo?: () => void;
}) {
  return (
    <View style={styles.aviso}>
      {carregando && <ActivityIndicator size="large" color={cores.azul} />}
      {!!erro && (
        <>
          <Text style={styles.avisoErro}>{erro}</Text>
          {aoTentarDeNovo && <Botao titulo="Tentar de novo" onPress={aoTentarDeNovo} />}
        </>
      )}
      {!!vazio && <Text style={styles.avisoVazio}>{vazio}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  botao: { backgroundColor: cores.azul, paddingVertical: 14, paddingHorizontal: 20, borderRadius: 10, alignItems: 'center' },
  botaoSecundario: { backgroundColor: cores.azulClaro },
  botaoTexto: { color: '#fff', fontWeight: '700', fontSize: 16 },
  etiqueta: { backgroundColor: cores.azulClaro, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  etiquetaTexto: { color: cores.azul, fontSize: 12, fontWeight: '700' },
  opcao: { borderRadius: 20, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.card, paddingHorizontal: 14, paddingVertical: 6 },
  opcaoAtiva: { backgroundColor: cores.azul, borderColor: cores.azul },
  opcaoTexto: { color: cores.texto, fontSize: 14, fontWeight: '600' },
  estatistica: { flex: 1, backgroundColor: cores.azulClaro, borderRadius: 10, padding: 10, alignItems: 'center' },
  estatisticaValor: { color: cores.azul, fontSize: 18, fontWeight: '800' },
  estatisticaRotulo: { color: cores.textoClaro, fontSize: 12, marginTop: 2, textAlign: 'center' },
  linha: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: cores.borda },
  linhaRotulo: { color: cores.textoClaro, fontSize: 14, flexShrink: 1 },
  linhaValor: { color: cores.texto, fontSize: 14, fontWeight: '600', flex: 1, textAlign: 'right' },
  aviso: { padding: 32, alignItems: 'center', gap: 16 },
  avisoErro: { color: cores.erro, textAlign: 'center', fontSize: 15 },
  avisoVazio: { color: cores.textoClaro, textAlign: 'center', fontSize: 15 },
});