const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const port = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());

const admin = require("firebase-admin");

const serviceAccount = require("./smart-deals-firebase-adminsdk.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const verifyFireBaseToken = async(req, res, next) => { 
  const authorization = req.headers.authorization;
  if (!authorization) {
    return res.status(401).send({ message: 'unauthorised access' })
  }
  const token = authorization.split(' ')[1]
  try {
    const decode = await admin.auth().verifyIdToken(token)
    console.log('inside', decode);
    req.token_email=decode.email
    next()
   }
  catch (error) {
    return res.status(401).send({ message: 'unauthorised access' });
  }
}

// SmartDB TvOxfo4Psw8iB7MN

const uri =
  'mongodb+srv://SmartDB:TvOxfo4Psw8iB7MN@cluster0.2gqzmaz.mongodb.net/?appName=Cluster0';
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

app.get('/', (req, res) => {
  res.send('Hello world');
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const SmartDB = client.db('smartDB');
    const productCollection = SmartDB.collection('products');
    // get part
    app.get('/products', async (req, res) => {
      const cursor = productCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });

    app.get('/products/recent', async(req, res) => {
      const cursor = productCollection.find().sort({ created_at: -1 }).limit(6);
      const result = await cursor.toArray()
      res.send(result)
    })

    app.get('/products/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) }
      const result = await productCollection.findOne(query);
      res.send(result)
    })

    //post part
    app.post('/products',verifyFireBaseToken, async (req, res) => {
      const products = req.body;
      console.log('post', req.headers);

      const result = await productCollection.insertOne(products);
      res.send(result);
    });

    // delete part
    app.delete('/products/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await productCollection.deleteOne(query);
      res.send(result);
    });

    // update part
    app.patch('/products/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const update = { $set:  req.body  };
      const options = {};
      const result = await productCollection.updateOne(query, update, options);
      res.send(result);
    });

    // Send a ping to confirm a successful connection
    await client.db('admin').command({ ping: 1 });
    console.log(
      'Pinged your deployment. You successfully connected to MongoDB!'
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.listen(port, () => {
  console.log(`Port is ${port}`);
});
