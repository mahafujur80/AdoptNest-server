const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const app = express()
const port = 5000
const dns = require('node:dns/promises')
dns.setServers(['1.1.1.1', '8.8.8.8'])

app.use(cors())
app.use(express.json())
dotenv.config()

const uri = process.env.MONGO_URI




// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const AdoptNestDB = client.db('AdoptNestDB')
    const petsCollection = AdoptNestDB.collection('pets')
    const adoptReqCollection = AdoptNestDB.collection('adoptRequest')


    app.get('/feature', async (req, res) => {
      const result = await petsCollection.find().limit(6).toArray()
      res.send(result)
    })
    //post a pet in pets collection
    app.post('/pets', async (req, res) => {
      const newPet = req.body
      const result = await petsCollection.insertOne(newPet)
      res.json(result)
    })
    //get all pet
    app.get('/pets', async (req, res) => {
      const result = await petsCollection.find().toArray()
      res.json(result)
    })
    // get a single pet by id 
    app.get('/pets/:petId', async (req, res) => {
      const { petId } = req.params;
      const result = await petsCollection.find({ _id: new ObjectId(petId) }).toArray()
      res.json(result)
    })
    //delete pet by owner
    app.delete('/pets/:petId', async(req, res)=>{
      const { petId } = req.params;
      const result = await petsCollection.deleteOne({_id: new ObjectId(petId)})
      console.log(result)
      res.json(result)
    })
    //update pet by owner
    app.patch('/pets/:petId', async(req, res)=>{
      const { petId } = req.params;
      const newData = req.body;
      const result = await petsCollection.updateOne(
        {_id: new ObjectId(petId)},
        {$set: newData}
    )
      res.json(result)
    })
    // get own pet by useId
    app.get('/pets/user/:userId', async(req, res)=>{
      const {userId} = req.params;
    
      const myPet = await petsCollection.find({userId: userId}).toArray();
      res.json(myPet)
    })


    // post a adopt request
    app.post('/adopted', async (req, res) => { 
      const adoptData = req.body;

      const existing = await adoptReqCollection.findOne({
        petId: adoptData.petId,
        requesterEmail: adoptData.requesterEmail,
        userId: adoptData.userId,
      });

      if (existing) {
        return res.status(400).json({
          error: "You have already submitted adoption request for this pet"
        });
      }

      const isOwner = await petsCollection.findOne({ userId: adoptData.userId })

      if (isOwner) {
        return res.status(400).json({
          error: "You can't adopt your own pet"
        });
      }

      const result = await adoptReqCollection.insertOne(adoptData)
      res.json(result)
    })
    // delete adopt pet request form my request
    app.delete('/adopted/:petId', async(req, res)=>{
      const {petId} = req.params;
      const result = await adoptReqCollection.deleteOne({petId: petId})
      res.json(result)
    })
    // request adopt get by pet id
    app.get('/adopted/:petId', async(req, res)=>{
        const { petId } = req.params;
        const adoptReq = await adoptReqCollection.find({petId: petId}).toArray()
        res.json(adoptReq)
    })

    //get adopt request by use id
    app.get('/adopted/user/:userId', async (req, res) => {
      const { userId } = req.params;
      const result = await adoptReqCollection.find({ userId: userId }).toArray()
      res.json(result)
    })
    // accept req btn
    app.patch('/adopted/approved/:userId/:petId', async(req, res)=>{
      const { userId, petId } = req.params;

       await adoptReqCollection.updateOne(
        {userId: userId,
         petId: petId
        },
        {$set:{ status: 'Approved'}}
      );
       
      await adoptReqCollection.updateMany(
        { 
          petId: petId,
          userId: {$ne: userId}
        },
        {$set:{status: 'Rejected'}}
      )

      // update in mai pet colletion
      await petsCollection.updateOne(
        {_id: new ObjectId(petId)},
        {$set:{status: 'Adopted'}}
      )

       res.json({ success: true });
    })

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);






app.get('/', (req, res) => {
  res.send('Hello Developer Your Server Is Live.....')
})

app.listen(port, () => {
  console.log(`server is running in port ${port} !!!!`)
})