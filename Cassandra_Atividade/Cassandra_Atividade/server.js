const express = require('express');
const bodyParser = require('body-parser');
const cassandra = require('cassandra-driver');
const path = require('path');

const app = express();
const port = 3000;

app.use(bodyParser.json());

app.use(express.static(path.join(__dirname, 'public')));

const client = new cassandra.Client({
  contactPoints: ['127.0.0.1'],   
  localDataCenter: 'datacenter1', 
  keyspace: 'filmes'
});

app.get('/filmes', async (req, res) => {
  try {
    const query = 'SELECT id, nome FROM filmes;';
    const result = await client.execute(query);

    const filmes = result.rows.map(row => ({
      id: row.id.toString(), 
      nome: row.nome
    }));

    res.json(filmes);
  } catch (err) {
    console.error('Erro ao buscar filmes:', err);
    res.status(500).json({ erro: 'Erro ao buscar filmes' });
  }
});

app.post('/filmes', async (req, res) => {
  try {
    const { nome } = req.body;

    if (!nome) {
      return res.status(400).json({ erro: 'Campo "nome" é obrigatório.' });
    }

    const query = 'INSERT INTO filmes (id, nome) VALUES (uuid(), ?);';
    const params = [nome];

    await client.execute(query, params, { prepare: true });

    res.json({ mensagem: 'Filme cadastrado com sucesso!' });
  } catch (err) {
    console.error('Erro ao inserir filme:', err);
    res.status(500).json({ erro: 'Erro ao inserir filme' });
  }
});

app.post('/avaliacoes', async (req, res) => {
  try {
    const { id_filme, usuario, nota } = req.body;

    if (!id_filme || !usuario || nota === undefined) {
      return res.status(400).json({ erro: 'Campos "id_filme", "usuario" e "nota" são obrigatórios.' });
    }

    const notaInt = parseInt(nota, 10);
    if (isNaN(notaInt) || notaInt < 0 || notaInt > 10) {
      return res.status(400).json({ erro: 'Nota deve ser um número entre 0 e 10.' });
    }

    const data = new Date();

    const query = `
      INSERT INTO avaliacoes (id_filme, data, nota, usuario)
      VALUES (?, ?, ?, ?);
    `;
    const params = [ id_filme, data, notaInt, usuario ];

    await client.execute(query, params, { prepare: true });

    res.json({ mensagem: 'Avaliação salva com sucesso!' });
  } catch (err) {
    console.error('Erro ao inserir avaliação:', err);
    res.status(500).json({ erro: 'Erro ao inserir avaliação' });
  }
});

app.get('/avaliacoes/:id_filme', async (req, res) => {
  try {
    const { id_filme } = req.params;

    const query = `
      SELECT id_filme, data, nota, usuario
      FROM avaliacoes
      WHERE id_filme = ?;
    `;
    const params = [ id_filme ];

    const result = await client.execute(query, params, { prepare: true });

    const avaliacoes = result.rows.map(row => ({
      id_filme: row.id_filme.toString(),
      data: row.data,   
      nota: row.nota,
      usuario: row.usuario
    }));

    res.json(avaliacoes);
  } catch (err) {
    console.error('Erro ao buscar avaliações:', err);
    res.status(500).json({ erro: 'Erro ao buscar avaliações' });
  }
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});

