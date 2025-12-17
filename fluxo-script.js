// Variáveis globais
let estadoNome = '';
let dataSaldoInicial = '';
let dataSaldoFinal = '';
let allTransactions = []; // Para armazenar todas as transações para a tabela

// Funções de formatação
function formatarMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor);
}

function formatarData(dataStr) {
  if (!dataStr) return '--/--/----';
  // Assume que a data está no formato YYYY-MM-DD se vier do localStorage
  const [ano, mes, dia] = dataStr.split('-');
  return `${dia}/${mes}/${ano}`;
}

// Função auxiliar para calcular o total de uma lista de itens
function calcularTotal(itens) {
  return (itens || []).reduce((total, item) => total + (Number(item.valor) || 0), 0);
}

// Carregar dados do localStorage
function carregarDadosDoIndex() {

  try {
    const dataFromStorage = localStorage.getItem('conciliacao_espartano2');
    if (!dataFromStorage) {
      mostrarMensagemVazia();
      return;
    }

    const data = JSON.parse(dataFromStorage);


    const saldoInicial = data.saldoInicial || 0;
    const saldoFinal = data.saldoFinal || 0;
    
    // Carregar listas
    const renovacoes = data.renovacoes || [];
    const novos = data.novos || [];
    const entradas = data.entradas || [];
    const saidas = data.saidas || [];

    // Armazenar globalmente
    estadoNome = data.estadoNome || 'Estado/Local não informado';
    dataSaldoInicial = data.dataSaldoInicial || '';
    dataSaldoFinal = data.dataSaldoFinal || '';

    // Calcular totais
    const totRenovacoes = calcularTotal(renovacoes);
    const totNovos = calcularTotal(novos);
    const totEntradas = calcularTotal(entradas);
    const totSaidas = calcularTotal(saidas);

    // Calcular Saldo Total (usando Saldo Final como base para o card)
    const saldoTotal = saldoFinal; 
    
    // Calcular Entradas Totais (para o card)
    const entradasTotais = totRenovacoes + totNovos + totEntradas;

    // Calcular Saídas Totais (para o card)
    const saidasTotais = totSaidas;
    


    // Juntar todas as transações para a tabela
    allTransactions = [
      ...renovacoes.map(item => ({ data: formatarData(item.data), descricao: `Renovação: ${item.nome}`, valor: item.valor, tipo: 'entrada' })),
      ...novos.map(item => ({ data: formatarData(item.data), descricao: `Novo Cliente: ${item.nome}`, valor: item.valor, tipo: 'entrada' })),
      ...entradas.map(item => ({ data: formatarData(item.data), descricao: `Entrada Diversa: ${item.nome}`, valor: item.valor, tipo: 'entrada' })),
      ...saidas.map(item => ({ data: formatarData(item.data), descricao: `Saída Diversa: ${item.nome}`, valor: item.valor, tipo: 'saida' }))
    ];
    
    // Ordenar por data (assumindo que o campo 'data' nas listas originais é YYYY-MM-DD)
    allTransactions.sort((a, b) => {
      const dateA = a.data.split('/').reverse().join('');
      const dateB = b.data.split('/').reverse().join('');
      return dateA.localeCompare(dateB);
    });

    // Atualizar interface
    atualizarCards(saldoTotal, entradasTotais, saidasTotais);
    atualizarGraficoLinha(saldoInicial, saldoFinal, entradasTotais, saidasTotais);
    atualizarGraficoPizza(entradasTotais, saidasTotais);
    atualizarTabelaTransacoes(allTransactions);

  } catch (e) {
    console.error("Erro ao carregar dados:", e);
    mostrarMensagemVazia();
  }
}

function mostrarMensagemVazia() {
  const mainEl = document.querySelector('main');
  if (mainEl) {
    mainEl.innerHTML = `
      <div style="text-align: center; padding: 40px; background: var(--card-bg); border-radius: 8px; margin: 20px;">
        <i class="fa-solid fa-inbox" style="font-size: 3rem; color: var(--muted); margin-bottom: 20px; display: block;"></i>
        <h2>Nenhum dado disponível</h2>
        <p style="color: var(--muted); margin: 15px 0;">Nenhum dado de conciliação foi encontrado no armazenamento local.</p>
        <p style="color: var(--muted); font-size: 0.9rem; margin-bottom: 20px;">Por favor, acesse a página de <strong>Conciliação</strong> e preencha os dados antes de visualizar a análise de fluxo.</p>
        <button onclick="window.location.href='index.html'" style="padding: 10px 20px; background: var(--primary); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500;">
          <i class="fa-solid fa-arrow-left"></i> Voltar para Conciliação
        </button>
      </div>
    `;
  }
}

function atualizarCards(saldoTotal, entradas, saidas) {
  document.getElementById('saldoTotalValue').textContent = formatarMoeda(saldoTotal);
  document.getElementById('entradasValue').textContent = formatarMoeda(entradas);
  document.getElementById('saidasValue').textContent = formatarMoeda(saidas);
  // O card de Previsão é um placeholder, mantido com valor fixo
}

let lineChartInstance = null;
function atualizarGraficoLinha(saldoInicial, saldoFinal, entradas, saidas) {
  const ctx = document.getElementById('lineChart').getContext('2d');
  
  if (lineChartInstance) {
    lineChartInstance.destroy();
  }

  // Dados simplificados para o gráfico de linha (simulando 4 meses)
  // O ideal seria ter dados mensais reais, mas com os dados atuais, simulamos o fluxo.
  const meses = ['JAN', 'FEV', 'MAR', 'ABR'];
  const dadosSimulados = [
    saldoInicial,
    saldoInicial + (entradas - saidas) * 0.25,
    saldoInicial + (entradas - saidas) * 0.50,
    saldoFinal // Usamos o saldo final como o ponto final
  ];

  // Configuração do tema para o Chart.js
  const isDark = !document.body.classList.contains('light-theme');
  const textColor = isDark ? '#e6eef8' : '#1f2937';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

  lineChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: meses,
      datasets: [{
        label: 'Fluxo Financeiro',
        data: dadosSimulados,
        borderColor: '#3b82f6', // Azul
        backgroundColor: 'rgba(59, 130, 246, 0.2)', // Área sombreada
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: textColor,
        pointHoverRadius: 7,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` ${context.dataset.label}: ${formatarMoeda(context.parsed.y)}`;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: {
            color: gridColor
          },
          ticks: {
            color: textColor,
            callback: function(value) {
              return formatarMoeda(value).split(' ')[1]; // Mostrar apenas o valor numérico
            }
          }
        },
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: textColor
          }
        }
      }
    }
  });
}

let pieChartInstance = null;
function atualizarGraficoPizza(entradas, saidas) {
  const ctx = document.getElementById('pieChart').getContext('2d');
  
  if (pieChartInstance) {
    pieChartInstance.destroy();
  }

  const total = entradas + saidas;
  const percentEntradas = total > 0 ? (entradas / total) * 100 : 0;
  const percentSaidas = total > 0 ? (saidas / total) * 100 : 0;

  const isDark = !document.body.classList.contains('light-theme');
  const textColor = isDark ? '#e6eef8' : '#1f2937';

  pieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Entradas', 'Saídas'],
      datasets: [{
        data: [entradas, saidas],
        backgroundColor: ['#10b981', '#ef4444'], // Verde para entrada, Vermelho para saída
        borderColor: isDark ? '#161b22' : '#ffffff',
        borderWidth: 4,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%', // Para fazer o gráfico de rosca
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            padding: 15,
            generateLabels: function(chart) {
              const data = chart.data;
              if (data.labels.length && data.datasets.length) {
                return data.labels.map((label, i) => {
                  const meta = chart.getDatasetMeta(0);
                  const style = meta.controller.getDatasetMeta().data[i].options.backgroundColor;
                  const value = data.datasets[0].data[i];
                  const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
                  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
                  
                  return {
                    text: `${label}: ${formatarMoeda(value)} (${percentage}%)`,
                    fillStyle: style,
                    strokeStyle: style,
                    lineWidth: 2,
                    hidden: isNaN(value) || value === 0,
                    index: i
                  };
                });
              }
              return [];
            }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.parsed;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
              return ` ${context.label}: ${formatarMoeda(value)} (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

function atualizarTabelaTransacoes(transacoes) {
  const tbody = document.getElementById('transactionTableBody');
  tbody.innerHTML = ''; // Limpar tabela

  if (transacoes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--muted);">Nenhuma transação encontrada.</td></tr>';
    return;
  }

  transacoes.forEach(t => {
    const row = tbody.insertRow();
    
    // Data
    let cell = row.insertCell();
    cell.textContent = t.data;
    
    // Descrição
    cell = row.insertCell();
    cell.textContent = t.descricao;
    cell.style.color = 'var(--text)';
    
    // Valor
    cell = row.insertCell();
    cell.textContent = formatarMoeda(t.valor);
    cell.style.color = t.tipo === 'entrada' ? 'var(--success)' : 'var(--danger)';
  });
}

function exportarPDF() {
  const elemento = document.querySelector('main');
  const opt = {
    margin: 10,
    filename: `resumo_financeiro_${estadoNome}_${new Date().toISOString().split('T')[0]}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
  };

  html2pdf().set(opt).from(elemento).save();
}

function exportarJPG() {
  // Captura a seção principal do dashboard
  html2canvas(document.querySelector('main'), {
    scale: 2,
    backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg')
  }).then(canvas => {
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/jpeg', 0.95);
    link.download = `resumo_financeiro_${estadoNome}_${new Date().toISOString().split('T')[0]}.jpg`;
    link.click();
  });
}

function exportarExcel() {
  // Esta função precisa ser refatorada para usar o novo formato de dados
  // Por enquanto, vamos manter a lógica original, mas o ideal seria usar allTransactions
  alert('A função de exportar Excel precisa ser atualizada para o novo formato de dados.');
}

// Inicializar ao carregar a página
window.addEventListener('DOMContentLoaded', function() {
  carregarDadosDoIndex();
});
