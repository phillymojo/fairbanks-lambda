import chromium from 'chrome-aws-lambda';
import puppeteerCore from 'puppeteer-core';
import puppeteerFull from 'puppeteer';

const isLambda = !!process.env.AWS_EXECUTION_ENV;
const puppeteer = isLambda ? puppeteerCore : puppeteerFull;

function getDate14DaysFromNow() {
  const today = new Date();
  const futureDate = new Date(today);
  futureDate.setDate(today.getDate() + 14);

  const month = String(futureDate.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
  const day = String(futureDate.getDate()).padStart(2, '0');
  const year = futureDate.getFullYear();

  return `${month}/${day}/${year}`;
}

export const handler = async () => {
  let browser;

  try {
    const executablePath = isLambda
      ? await chromium.executablePath
      : puppeteer.executablePath();

    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();

    // Load the page
    await page.goto('https://web.foretees.com/v5/servlet/LoginPrompt?cn=fairbanksranch', {
      waitUntil: 'networkidle2',
    });

    // 👇 Enter the username and password
    console.log('Entering username and password...');
    await page.type('input[name="user_name"]', process.env.FORETEES_USERNAME);
    await page.type('input[name="password"]', process.env.FORETEES_PASSWORD);

    // Click the login
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0' }),
      page.click('input[type="submit"]'),
    ]);

    // Wait for the successful login screen
    await page.waitForSelector('.welcome_member', { timeout: 5000 });
    const title = await page.title();
    console.log('Logged in - page title:', title);

    // Navigate to the tee sheet for 14 days from today
    await page.goto(`https://web.foretees.com/v5/fairbanksranch_golf_m24/Member_sheet?calDate=${getDate14DaysFromNow()}&course=-ALL-&displayOpt=0&show_calendar`, {
      waitUntil: 'networkidle2'
    });

    // Find first tee time available and select it
    await page.waitForSelector('.teetime_button', { timeout: 5000 }).catch(() => null);

    const teeTimeButtons = await page.$$('.teetime_button'); // $$ = querySelectorAll
    if (teeTimeButtons.length > 0) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle0' }),
        teeTimeButtons[0].click()
      ]);
      console.log('Clicked the first tee time button');
    } else {
      console.log('No tee times found');

      return {
        statusCode: 200,
        body: JSON.stringify({ message: 'No tee times available — terminated early' }),
      };
    }

    // Set the transport mode (i.e. 1/2 means cart)
    const unlockedPlayerRows = await page.$$('.ftS-unlockedPlayer');

    if (unlockedPlayerRows.length > 0) {
      const firstRow = unlockedPlayerRows[0];

      const transportSelect = await firstRow.$('select.transport_type');

      if (transportSelect) {
        await transportSelect.select('1/2');
        console.log('Selected "1/2" transport type for first unlocked player');
      } else {
        console.log('No transport_type <select> found inside the first unlocked player');
      }
    } else {
      console.log('No .ftS-unlockedPlayer rows found');
    }

    // Capture the date/time/course of the reservation
    await page.waitForSelector('.sub_instructions.date_time_course');

    const reservationDetails = await page.evaluate(() => {
      const container = document.querySelector('.sub_instructions.date_time_course');
      if (!container) return {};

      const spans = container.querySelectorAll('span');
      const extractText = (label) => {
        const span = Array.from(spans).find(s => s.textContent.includes(label));
        return span ? span.querySelector('b')?.textContent.trim() : 'UNKNOWN';
      };

      return {
        date: extractText('Date'),
        time: extractText('Time'),
        course: extractText('Course')
      };
    });

    console.log('📅 Date:', reservationDetails.date);
    console.log('🕒 Time:', reservationDetails.time);
    console.log('⛳ Course:', reservationDetails.course);

    // Submit the tee time
    await page.waitForSelector('a.submit_request_button');

    const okToSubmit = false;
    if (okToSubmit) {
      await page.click('a.submit_request_button');
      console.log('Clicked the submit button');

      await page.waitForFunction(
        () => document.body.innerText.includes('reservation has been accepted and processed') ||
          document.body.innerText.includes('Request Complete'),
        { timeout: 5000 }
      );

    }


    await page.screenshot({
      path: isLambda ? '/tmp/reservation-success.png' : 'reservation-success.png',
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ message: `Succesfully reserved the tee time on ${reservationDetails.date} at ${reservationDetails.time} on course ${reservationDetails.course}` }),
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  } finally {
    if (browser) await browser.close();
  }
};
