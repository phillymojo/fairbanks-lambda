# Fairbanks Lambda

An AWS Lambda function for automating golf tee time reservations at Fairbanks Ranch Golf Club using Puppeteer and Chrome AWS Lambda.

## Description

This project automates the process of booking golf tee times by:
- Logging into the ForeTees golf reservation system
- Navigating to the tee sheet for a date 14 days in the future
- Automatically selecting the first available tee time
- Setting transport preferences (cart)
- Capturing reservation details

## Prerequisites

- Node.js (version 14 or higher)
- AWS account with Lambda access
- ForeTees account credentials

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd fairbanks-lambda
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file with the following variables:
```
FORETEES_USERNAME=your_username
FORETEES_PASSWORD=your_password
```

## Dependencies

- `chrome-aws-lambda`: Chrome binary for AWS Lambda
- `puppeteer`: Browser automation library
- `puppeteer-core`: Lightweight version of Puppeteer
- `dotenv`: Environment variable management

## Usage

### Local Development
```bash
node test.js
```

### AWS Lambda Deployment
1. Create a deployment package:
```bash
zip -r function.zip . -x "node_modules/*" ".env" "*.git*"
```

2. Upload to AWS Lambda with the following configuration:
   - Runtime: Node.js 18.x
   - Handler: index.handler
   - Memory: 1024 MB (recommended)
   - Timeout: 30 seconds

## Environment Variables

- `FORETEES_USERNAME`: Your ForeTees login username
- `FORETEES_PASSWORD`: Your ForeTees login password
- `AWS_EXECUTION_ENV`: Automatically set by AWS Lambda

## Features

- Automatic login to ForeTees system
- Date calculation for 14 days in the future
- Tee time selection and booking
- Transport preference setting
- Reservation confirmation capture

## License

ISC

## Author

[Your Name] 